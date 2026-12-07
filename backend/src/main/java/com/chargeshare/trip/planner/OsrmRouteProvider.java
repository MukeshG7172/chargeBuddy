package com.chargeshare.trip.planner;

import com.chargeshare.trip.dto.NavigationStepDTO;
import com.chargeshare.trip.dto.RouteCoordinateDTO;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;

/**
 * Fetches road-network routes from OSRM (Open Source Routing Machine), decodes
 * the encoded polyline geometry into map coordinates, and extracts turn-by-turn steps.
 */
@Slf4j
@Component
public class OsrmRouteProvider {

    public static final String DEFAULT_OSRM_BASE_URL = "https://router.project-osrm.org";
    private static final int TIMEOUT_MS = 10000;

    private final String baseUrl;
    private final ObjectMapper objectMapper;

    public OsrmRouteProvider() {
        this(DEFAULT_OSRM_BASE_URL);
    }

    @Autowired
    public OsrmRouteProvider(@Value("${app.osrm.base-url:" + DEFAULT_OSRM_BASE_URL + "}") String baseUrl) {
        this(normalizeBaseUrl(baseUrl), new ObjectMapper());
    }

    OsrmRouteProvider(String baseUrl, ObjectMapper objectMapper) {
        this.baseUrl = normalizeBaseUrl(baseUrl);
        this.objectMapper = objectMapper;
    }

    private static String normalizeBaseUrl(String raw) {
        String value = (raw == null || raw.isBlank()) ? DEFAULT_OSRM_BASE_URL : raw.trim();
        return value.endsWith("/") ? value.substring(0, value.length() - 1) : value;
    }

    public static boolean isValidCoordinate(double lat, double lng) {
        return Double.isFinite(lat)
                && Double.isFinite(lng)
                && lat >= -90.0 && lat <= 90.0
                && lng >= -180.0 && lng <= 180.0;
    }

    /**
     * Fetch the driving route between origin and destination using OSRM.
     * Never throws on network or remote API errors; returns a typed status result instead.
     */
    public OsrmRouteResult getRoute(double originLat, double originLng, double destLat, double destLng) {
        if (!isValidCoordinate(originLat, originLng) || !isValidCoordinate(destLat, destLng)) {
            return OsrmRouteResult.failure("INVALID_COORDINATES", "Source or destination coordinates are out of range.");
        }

        String url = String.format(
                Locale.US,
                "%s/route/v1/driving/%.6f,%.6f;%.6f,%.6f?overview=full&geometries=polyline&steps=true",
                baseUrl, originLng, originLat, destLng, destLat
        );

        try {
            String body = executeGet(url);
            if (body == null || body.isBlank()) {
                return OsrmRouteResult.failure("UNAVAILABLE", "OSRM returned an empty response.");
            }
            return parseOsrmResponse(body);
        } catch (Exception ex) {
            log.warn("OSRM route lookup failed ({}): {}", url, ex.getMessage());
            return OsrmRouteResult.failure("UNAVAILABLE", "OSRM routing service is temporarily unavailable.");
        }
    }

    protected String executeGet(String url) throws Exception {
        HttpURLConnection conn = (HttpURLConnection) URI.create(url).toURL().openConnection();
        conn.setRequestMethod("GET");
        conn.setConnectTimeout(TIMEOUT_MS);
        conn.setReadTimeout(TIMEOUT_MS);
        conn.setRequestProperty("Accept", "application/json");
        conn.setRequestProperty("User-Agent", "ChargeBuddy-TripPlanner/1.0");

        try {
            int status = conn.getResponseCode();
            InputStream stream = (status == 400)
                    ? conn.getErrorStream()
                    : (status >= 200 && status < 300 ? conn.getInputStream() : null);

            if (stream == null) {
                log.warn("OSRM returned HTTP {} for {}", status, url);
                return null;
            }
            try (InputStream in = stream) {
                return new String(in.readAllBytes(), StandardCharsets.UTF_8);
            }
        } finally {
            conn.disconnect();
        }
    }

    public OsrmRouteResult parseOsrmResponse(String json) {
        try {
            JsonNode root = objectMapper.readTree(json);
            String code = root.path("code").asText("");
            if (!"Ok".equalsIgnoreCase(code)) {
                String msg = root.path("message").asText("No drivable road route found between these points.");
                if ("NoRoute".equalsIgnoreCase(code) || "NoSegment".equalsIgnoreCase(code)) {
                    return OsrmRouteResult.failure("NO_ROUTE", msg);
                }
                if ("InvalidValue".equalsIgnoreCase(code) || "InvalidQuery".equalsIgnoreCase(code)) {
                    return OsrmRouteResult.failure("INVALID_COORDINATES", msg);
                }
                return OsrmRouteResult.failure("UNAVAILABLE", msg);
            }

            JsonNode routes = root.path("routes");
            if (!routes.isArray() || routes.isEmpty()) {
                return OsrmRouteResult.failure("NO_ROUTE", "OSRM did not return any route for these coordinates.");
            }

            JsonNode primary = routes.get(0);
            double distanceMeters = primary.path("distance").asDouble(0.0);
            double durationSeconds = primary.path("duration").asDouble(0.0);
            String encodedPolyline = primary.path("geometry").asText("");

            List<RouteCoordinateDTO> coordinates = decodePolyline(encodedPolyline);
            if (coordinates.size() < 2 || distanceMeters <= 0.0) {
                return OsrmRouteResult.failure("NO_ROUTE", "OSRM returned an empty route geometry.");
            }

            List<NavigationStepDTO> steps = extractSteps(primary.path("legs"));

            double distanceKm = Math.round((distanceMeters / 1000.0) * 10.0) / 10.0;
            int durationMinutes = Math.max(1, (int) Math.round(durationSeconds / 60.0));

            return OsrmRouteResult.builder()
                    .status("OK")
                    .message("Live road-network route calculated via OSRM")
                    .distanceKm(distanceKm)
                    .durationMinutes(durationMinutes)
                    .encodedPolyline(encodedPolyline)
                    .geometry(coordinates)
                    .steps(steps)
                    .build();
        } catch (Exception ex) {
            log.warn("Failed to parse OSRM response: {}", ex.getMessage());
            return OsrmRouteResult.failure("UNAVAILABLE", "Invalid response received from OSRM routing service.");
        }
    }

    /**
     * Decodes a standard OSRM/Google Encoded Polyline (precision 1e5) into latitude/longitude pairs.
     */
    public static List<RouteCoordinateDTO> decodePolyline(String encoded) {
        if (encoded == null || encoded.isBlank()) {
            return Collections.emptyList();
        }
        List<RouteCoordinateDTO> points = new ArrayList<>();
        int index = 0;
        int len = encoded.length();
        int lat = 0;
        int lng = 0;

        while (index < len) {
            int shift = 0;
            int result = 0;
            int b;
            do {
                if (index >= len) return points;
                b = encoded.charAt(index++) - 63;
                result |= (b & 0x1f) << shift;
                shift += 5;
            } while (b >= 0x20);
            int dLat = ((result & 1) != 0) ? ~(result >> 1) : (result >> 1);
            lat += dLat;

            shift = 0;
            result = 0;
            do {
                if (index >= len) return points;
                b = encoded.charAt(index++) - 63;
                result |= (b & 0x1f) << shift;
                shift += 5;
            } while (b >= 0x20);
            int dLng = ((result & 1) != 0) ? ~(result >> 1) : (result >> 1);
            lng += dLng;

            double latDeg = Math.round((lat / 1e5) * 100000.0) / 100000.0;
            double lngDeg = Math.round((lng / 1e5) * 100000.0) / 100000.0;
            points.add(new RouteCoordinateDTO(latDeg, lngDeg));
        }

        return points;
    }

    private List<NavigationStepDTO> extractSteps(JsonNode legs) {
        if (!legs.isArray() || legs.isEmpty()) {
            return Collections.emptyList();
        }
        List<NavigationStepDTO> out = new ArrayList<>();
        for (JsonNode leg : legs) {
            JsonNode steps = leg.path("steps");
            if (!steps.isArray()) continue;
            for (JsonNode step : steps) {
                JsonNode maneuver = step.path("maneuver");
                String type = maneuver.path("type").asText("");
                String modifier = maneuver.path("modifier").asText("");
                String roadName = step.path("name").asText("").trim();
                String ref = step.path("ref").asText("").trim();
                String displayRoad = !roadName.isBlank() ? roadName : ref;

                double stepMeters = step.path("distance").asDouble(0.0);
                double stepSeconds = step.path("duration").asDouble(0.0);
                // Skip redundant 0-meter intermediate zero steps except depart/arrive
                if (stepMeters <= 0.5 && !"depart".equals(type) && !"arrive".equals(type)) {
                    continue;
                }

                JsonNode loc = maneuver.path("location");
                Double stepLng = (loc.isArray() && loc.size() >= 2) ? loc.get(0).asDouble() : null;
                Double stepLat = (loc.isArray() && loc.size() >= 2) ? loc.get(1).asDouble() : null;

                out.add(NavigationStepDTO.builder()
                        .instruction(formatInstruction(type, modifier, displayRoad, maneuver.path("exit").asInt(0)))
                        .roadName(displayRoad)
                        .maneuverType(type)
                        .maneuverModifier(modifier)
                        .distanceKm(Math.round((stepMeters / 1000.0) * 100.0) / 100.0)
                        .durationMinutes((int) Math.round(stepSeconds / 60.0))
                        .latitude(stepLat)
                        .longitude(stepLng)
                        .build());
            }
        }
        return out;
    }

    private String formatInstruction(String type, String modifier, String roadName, int exit) {
        String modText = modifier.isBlank() ? "" : modifier.replace('_', ' ');
        String onto = roadName.isBlank() ? "" : " onto " + roadName;

        return switch (type) {
            case "depart" -> roadName.isBlank()
                    ? ("Start" + (modText.isBlank() ? "" : " heading " + modText))
                    : ("Start on " + roadName);
            case "arrive" -> "Arrive at destination";
            case "turn" -> "Turn " + (modText.isBlank() ? "ahead" : modText) + onto;
            case "new name", "continue" -> "Continue " + (modText.isBlank() ? "straight" : modText) + onto;
            case "merge" -> "Merge " + modText + onto;
            case "on ramp", "off ramp" -> (type.equals("on ramp") ? "Take ramp" : "Take exit ramp")
                    + (modText.isBlank() ? "" : " " + modText) + onto;
            case "fork" -> "Keep " + (modText.isBlank() ? "straight" : modText) + " at fork" + onto;
            case "roundabout", "rotary" -> "Enter roundabout"
                    + (exit > 0 ? " and take exit " + exit : "") + onto;
            case "end of road" -> "At end of road, turn " + (modText.isBlank() ? "ahead" : modText) + onto;
            default -> {
                String action = (type.isBlank() ? "Proceed" : capitalize(type.replace('_', ' ')));
                yield (action + (modText.isBlank() ? "" : " " + modText) + onto).trim();
            }
        };
    }

    private String capitalize(String text) {
        if (text == null || text.isEmpty()) return "";
        return Character.toUpperCase(text.charAt(0)) + text.substring(1);
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class OsrmRouteResult {
        private String status;
        private String message;
        private Double distanceKm;
        private Integer durationMinutes;
        private String encodedPolyline;
        private List<RouteCoordinateDTO> geometry;
        private List<NavigationStepDTO> steps;

        public boolean isOk() {
            return "OK".equalsIgnoreCase(status) && geometry != null && geometry.size() >= 2;
        }

        public static OsrmRouteResult failure(String status, String message) {
            return OsrmRouteResult.builder()
                    .status(status)
                    .message(message)
                    .geometry(Collections.emptyList())
                    .steps(Collections.emptyList())
                    .build();
        }
    }
}
