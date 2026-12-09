package com.chargeshare.trip.service;

import com.chargeshare.charger.entity.Charger;
import com.chargeshare.charger.entity.ChargerStatus;
import com.chargeshare.charger.repository.ChargerRepository;
import com.chargeshare.exception.ApiException;
import com.chargeshare.trip.dto.CorridorRouteDTO;
import com.chargeshare.trip.dto.NavigationStepDTO;
import com.chargeshare.trip.dto.RouteCoordinateDTO;
import com.chargeshare.trip.dto.TripPlanRequestDTO;
import com.chargeshare.trip.dto.TripPlanResponseDTO;
import com.chargeshare.trip.dto.TripWaypointDTO;
import com.chargeshare.trip.planner.OsrmRouteProvider;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;

@Slf4j
@Service
public class TripService {

    private final ChargerRepository chargerRepository;
    private final OsrmRouteProvider osrmRouteProvider;

    public TripService(ChargerRepository chargerRepository) {
        this(chargerRepository, null);
    }

    @Autowired
    public TripService(ChargerRepository chargerRepository, OsrmRouteProvider osrmRouteProvider) {
        this.chargerRepository = chargerRepository;
        this.osrmRouteProvider = osrmRouteProvider;
    }

    private static final Map<String, double[]> CITY_COORDINATES = Map.ofEntries(
            Map.entry("chennai", new double[]{13.0827, 80.2707}),
            Map.entry("sriperumbudur", new double[]{12.9675, 79.9436}),
            Map.entry("kanchipuram", new double[]{12.8342, 79.7036}),
            Map.entry("chengalpattu", new double[]{12.6819, 79.9888}),
            Map.entry("mahabalipuram", new double[]{12.6208, 80.1944}),
            Map.entry("tindivanam", new double[]{12.2330, 79.6508}),
            Map.entry("pondicherry", new double[]{11.9416, 79.8083}),
            Map.entry("puducherry", new double[]{11.9416, 79.8083}),
            Map.entry("villupuram", new double[]{11.9401, 79.4861}),
            Map.entry("cuddalore", new double[]{11.7480, 79.7714}),
            Map.entry("chidambaram", new double[]{11.3982, 79.6954}),
            Map.entry("tiruvannamalai", new double[]{12.2253, 79.0747}),
            Map.entry("vellore", new double[]{12.9165, 79.1325}),
            Map.entry("ambur", new double[]{12.7915, 78.7167}),
            Map.entry("vaniyambadi", new double[]{12.6825, 78.6210}),
            Map.entry("krishnagiri", new double[]{12.5186, 78.2137}),
            Map.entry("hosur", new double[]{12.7409, 77.8253}),
            Map.entry("dharmapuri", new double[]{12.1211, 78.1582}),
            Map.entry("kallakurichi", new double[]{11.7384, 78.9639}),
            Map.entry("attur", new double[]{11.5944, 78.6004}),
            Map.entry("salem", new double[]{11.6643, 78.1460}),
            Map.entry("namakkal", new double[]{11.2189, 78.1677}),
            Map.entry("erode", new double[]{11.3410, 77.7172}),
            Map.entry("tiruppur", new double[]{11.1085, 77.3411}),
            Map.entry("coimbatore", new double[]{11.0168, 76.9558}),
            Map.entry("pollachi", new double[]{10.6589, 77.0082}),
            Map.entry("ooty", new double[]{11.4102, 76.6950}),
            Map.entry("karur", new double[]{10.9601, 78.0766}),
            Map.entry("perambalur", new double[]{11.2342, 78.8807}),
            Map.entry("trichy", new double[]{10.7905, 78.7047}),
            Map.entry("tiruchirappalli", new double[]{10.7905, 78.7047}),
            Map.entry("thanjavur", new double[]{10.7870, 79.1378}),
            Map.entry("kumbakonam", new double[]{10.9602, 79.3845}),
            Map.entry("nagapattinam", new double[]{10.7672, 79.8449}),
            Map.entry("pudukkottai", new double[]{10.3797, 78.8208}),
            Map.entry("dindigul", new double[]{10.3624, 77.9695}),
            Map.entry("madurai", new double[]{9.9252, 78.1198}),
            Map.entry("theni", new double[]{10.0104, 77.4768}),
            Map.entry("karaikudi", new double[]{10.0735, 78.7732}),
            Map.entry("sivaganga", new double[]{9.8433, 78.4809}),
            Map.entry("ramanathapuram", new double[]{9.3639, 78.8395}),
            Map.entry("rameswaram", new double[]{9.2876, 79.3129}),
            Map.entry("virudhunagar", new double[]{9.5680, 77.9624}),
            Map.entry("kovilpatti", new double[]{9.1715, 77.8696}),
            Map.entry("tirunelveli", new double[]{8.7139, 77.7567}),
            Map.entry("tuticorin", new double[]{8.7642, 78.1348}),
            Map.entry("nagercoil", new double[]{8.1833, 77.4119}),
            Map.entry("kanyakumari", new double[]{8.0883, 77.5385}),
            Map.entry("bengaluru", new double[]{12.9716, 77.5946}),
            Map.entry("bangalore", new double[]{12.9716, 77.5946}),
            Map.entry("kochi", new double[]{9.9312, 76.2673}),
            Map.entry("cochin", new double[]{9.9312, 76.2673}),
            Map.entry("hyderabad", new double[]{17.3850, 78.4867}),
            Map.entry("mysuru", new double[]{12.2958, 76.6394}),
            Map.entry("mysore", new double[]{12.2958, 76.6394})
    );

    /**
     * Returns pre-configured highway corridors with waypoint infrastructure.
     */
    public List<CorridorRouteDTO> getCorridors() {
        return List.of(
                buildChennaiBengaluruCorridor(),
                buildChennaiPondicherryCorridor(),
                buildChennaiCoimbatoreCorridor()
        );
    }

    /**
     * Retrieves a single corridor by its ID.
     */
    public Optional<CorridorRouteDTO> getCorridorById(String id) {
        return getCorridors().stream()
                .filter(c -> c.getId().equalsIgnoreCase(id))
                .findFirst();
    }

    /**
     * Computes dynamic battery depletion, charging stops, duration, and energy costs.
     * Supports both pre-configured corridors and custom source/destination routes.
     */
    public TripPlanResponseDTO planTrip(TripPlanRequestDTO request) {
        validateCoordinatePair(request.getOriginLatitude(), request.getOriginLongitude(), "Source");
        validateCoordinatePair(request.getDestinationLatitude(), request.getDestinationLongitude(), "Destination");

        CorridorRouteDTO corridor;
        boolean hasCustomOriginDest = (request.getCustomOrigin() != null && !request.getCustomOrigin().isBlank()) &&
                                      (request.getCustomDestination() != null && !request.getCustomDestination().isBlank());
        boolean hasExplicitCoords = request.getOriginLatitude() != null && request.getDestinationLatitude() != null;

        if (hasCustomOriginDest || hasExplicitCoords || "custom".equalsIgnoreCase(request.getCorridorId())) {
            corridor = buildCustomCorridor(request);
        } else {
            String corridorId = (request.getCorridorId() != null && !request.getCorridorId().isBlank())
                    ? request.getCorridorId()
                    : "chennai-bengaluru";
            corridor = getCorridorById(corridorId)
                    .orElseGet(this::buildChennaiBengaluruCorridor);
            corridor = enrichPredefinedCorridorWithOsrm(corridor);
        }

        if ("NO_ROUTE".equalsIgnoreCase(corridor.getRouteSource())) {
            String notice = (corridor.getRouteNotice() != null && !corridor.getRouteNotice().isBlank())
                    ? corridor.getRouteNotice()
                    : "No drivable road route found between these points.";
            return TripPlanResponseDTO.builder()
                    .corridorId(corridor.getId())
                    .corridorTitle(corridor.getTitle())
                    .origin(corridor.getOrigin())
                    .destination(corridor.getDestination())
                    .totalDistanceKm(0.0)
                    .estimatedDriveTimeMinutes(0)
                    .estimatedTravelTimeMinutes(0)
                    .totalChargingTimeMinutes(0)
                    .initialSocPercent(0.0)
                    .finalArrivalSocPercent(0.0)
                    .totalEnergyConsumedKwh(0.0)
                    .estimatedChargingCost(BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP))
                    .isFeasibleWithoutStranding(false)
                    .advice("No route found between " + corridor.getOrigin() + " and " + corridor.getDestination() + ". No stop recommendation available.")
                    .routeSource("NO_ROUTE")
                    .routeNotice(notice)
                    .encodedPolyline(null)
                    .routeGeometry(Collections.emptyList())
                    .navigationSteps(Collections.emptyList())
                    .itinerary(Collections.emptyList())
                    .build();
        }

        double batteryCapacity = (request.getBatteryCapacityKwh() != null && request.getBatteryCapacityKwh() > 0)
                ? request.getBatteryCapacityKwh()
                : 40.5; // Default Tata Nexon EV 40.5 kWh

        double startSoc = (request.getStartSocPercent() != null && request.getStartSocPercent() > 0)
                ? Math.min(100.0, request.getStartSocPercent())
                : 85.0; // Default 85% starting SoC

        double consumptionWhPerKm = (request.getConsumptionWhPerKm() != null && request.getConsumptionWhPerKm() > 0)
                ? request.getConsumptionWhPerKm()
                : 140.0; // Standard highway consumption 140 Wh/km

        double minSafetySoc = (request.getMinSafetySocPercent() != null && request.getMinSafetySocPercent() > 0)
                ? request.getMinSafetySocPercent()
                : 15.0; // Safety buffer 15%

        log.info("Simulating trip plan for corridor={}, vehicle={}, capacity={}kWh, startSoC={}%",
                corridor.getId(), request.getVehicleModel(), batteryCapacity, startSoc);

        List<TripWaypointDTO> originalWaypoints = corridor.getWaypoints();
        List<TripWaypointDTO> simulatedWaypoints = new ArrayList<>();

        double currentSoc = startSoc;
        int totalChargingMinutes = 0;
        BigDecimal totalChargingCost = BigDecimal.ZERO;
        double totalEnergyConsumedKwh = 0.0;
        boolean isFeasible = true;
        int plannedStopsCount = 0;

        // Try to match available chargers from DB (bounded query instead of full-table findAll)
        List<Charger> dbChargers = chargerRepository.findTop10ByStatusOrderByCreatedAtAsc(ChargerStatus.AVAILABLE);
        Map<String, String> realChargerMapping = new HashMap<>();
        if (!dbChargers.isEmpty()) {
            for (int i = 0; i < dbChargers.size(); i++) {
                realChargerMapping.put("chg-" + (i + 1), dbChargers.get(i).getId());
            }
        }

        for (int i = 0; i < originalWaypoints.size(); i++) {
            TripWaypointDTO orig = originalWaypoints.get(i);
            TripWaypointDTO wp = cloneWaypoint(orig);

            // Assign real charger ID if mapped or available
            if (wp.getChargerId() != null && !dbChargers.isEmpty()) {
                String mappedId = realChargerMapping.get(wp.getChargerId());
                if (mappedId != null) {
                    wp.setChargerId(mappedId);
                } else if (!dbChargers.isEmpty()) {
                    wp.setChargerId(dbChargers.get(i % dbChargers.size()).getId());
                }
            }

            if (i == 0) {
                // Origin waypoint
                wp.setArrivalSocPercent(roundOneDecimal(startSoc));
                wp.setTargetDepartureSocPercent(roundOneDecimal(startSoc));
                wp.setIsChargingStop(false);
                wp.setRecommendedChargeMinutes(0L);
                simulatedWaypoints.add(wp);
                continue;
            }

            // Calculate consumption from previous waypoint
            double hopDistanceKm = wp.getDistanceFromPrevKm() != null ? wp.getDistanceFromPrevKm() : 0.0;
            double energyUsedKwh = (hopDistanceKm * consumptionWhPerKm) / 1000.0;
            totalEnergyConsumedKwh += energyUsedKwh;

            double socDropPercent = (energyUsedKwh / batteryCapacity) * 100.0;
            double arrivalSoc = currentSoc - socDropPercent;

            if (arrivalSoc <= 0.0) {
                arrivalSoc = 0.0;
                isFeasible = false;
            }

            wp.setArrivalSocPercent(roundOneDecimal(arrivalSoc));

            boolean isLastWaypoint = (i == originalWaypoints.size() - 1);

            if (isLastWaypoint) {
                wp.setIsChargingStop(false);
                wp.setTargetDepartureSocPercent(roundOneDecimal(arrivalSoc));
                wp.setRecommendedChargeMinutes(0L);
                currentSoc = arrivalSoc;
                if (arrivalSoc < minSafetySoc) {
                    isFeasible = false;
                }
            } else {
                // Lookahead to see if next leg needs charging here
                TripWaypointDTO nextWp = originalWaypoints.get(i + 1);
                double nextLegDist = nextWp.getDistanceFromPrevKm() != null ? nextWp.getDistanceFromPrevKm() : 0.0;
                double nextLegEnergy = (nextLegDist * consumptionWhPerKm) / 1000.0;
                double nextLegSocDrop = (nextLegEnergy / batteryCapacity) * 100.0;

                boolean mustChargeNow = (arrivalSoc - nextLegSocDrop < minSafetySoc) || (arrivalSoc < minSafetySoc + 5.0);

                if (mustChargeNow && wp.getPowerOutputKw() != null && wp.getPowerOutputKw() > 0) {
                    // Plan charging stop to 80% SoC
                    double targetSoc = Math.min(85.0, Math.max(80.0, arrivalSoc + 25.0));
                    double energyToChargeKwh = Math.max(0.0, ((targetSoc - arrivalSoc) / 100.0) * batteryCapacity);

                    double powerKw = wp.getPowerOutputKw();
                    // Factor 1.12 for CV tapering curve & thermal efficiency
                    long chargeMinutes = Math.max(15L, Math.round((energyToChargeKwh / powerKw) * 60.0 * 1.12));

                    BigDecimal price = (wp.getPricePerKwh() != null && wp.getPricePerKwh().compareTo(BigDecimal.ZERO) > 0)
                            ? wp.getPricePerKwh()
                            : BigDecimal.valueOf(18.00);

                    BigDecimal cost = price.multiply(BigDecimal.valueOf(energyToChargeKwh)).setScale(2, RoundingMode.HALF_UP);

                    wp.setIsChargingStop(true);
                    wp.setTargetDepartureSocPercent(roundOneDecimal(targetSoc));
                    wp.setRecommendedChargeMinutes(chargeMinutes);

                    currentSoc = targetSoc;
                    totalChargingMinutes += chargeMinutes;
                    totalChargingCost = totalChargingCost.add(cost);
                    plannedStopsCount++;
                } else {
                    wp.setIsChargingStop(false);
                    wp.setTargetDepartureSocPercent(roundOneDecimal(arrivalSoc));
                    wp.setRecommendedChargeMinutes(0L);
                    currentSoc = arrivalSoc;
                }
            }

            simulatedWaypoints.add(wp);
        }

        // Prefer OSRM road duration when available; otherwise estimate at 60 km/h
        int drivingMinutes = (corridor.getTotalDurationMinutes() != null && corridor.getTotalDurationMinutes() > 0)
                ? corridor.getTotalDurationMinutes()
                : (int) Math.round((corridor.getTotalDistanceKm() / 60.0) * 60.0);
        int totalTripMinutes = drivingMinutes + totalChargingMinutes;

        double finalArrivalSoc = simulatedWaypoints.isEmpty() ? 0.0 : simulatedWaypoints.get(simulatedWaypoints.size() - 1).getArrivalSocPercent();

        String advice;
        if (!isFeasible) {
            advice = "Warning: Starting SoC of " + Math.round(startSoc) + "% may be too low for " + corridor.getTitle() +
                    ". Consider starting at 90%+ or booking additional waypoint chargers.";
        } else if (plannedStopsCount == 0) {
            advice = "Direct trip feasible! Your vehicle range (" + Math.round((batteryCapacity * 1000.0) / consumptionWhPerKm) +
                    " km) easily covers " + corridor.getTotalDistanceKm() + " km with " + Math.round(finalArrivalSoc) + "% safe arrival buffer.";
        } else {
            advice = "Optimal plan: " + plannedStopsCount + " fast-charging stop(s) scheduled. Reaching " +
                    corridor.getDestination() + " safely with " + Math.round(finalArrivalSoc) + "% reserve SoC.";
        }

        return TripPlanResponseDTO.builder()
                .corridorId(corridor.getId())
                .corridorTitle(corridor.getTitle())
                .origin(corridor.getOrigin())
                .destination(corridor.getDestination())
                .totalDistanceKm(corridor.getTotalDistanceKm())
                .estimatedDriveTimeMinutes(drivingMinutes)
                .estimatedTravelTimeMinutes(totalTripMinutes)
                .totalChargingTimeMinutes(totalChargingMinutes)
                .initialSocPercent(roundOneDecimal(startSoc))
                .finalArrivalSocPercent(roundOneDecimal(finalArrivalSoc))
                .totalEnergyConsumedKwh(roundOneDecimal(totalEnergyConsumedKwh))
                .estimatedChargingCost(totalChargingCost.setScale(2, RoundingMode.HALF_UP))
                .isFeasibleWithoutStranding(isFeasible)
                .advice(advice)
                .routeSource(corridor.getRouteSource() != null ? corridor.getRouteSource() : "FALLBACK")
                .routeNotice(corridor.getRouteNotice())
                .encodedPolyline(corridor.getEncodedPolyline())
                .routeGeometry(corridor.getRouteGeometry() != null ? corridor.getRouteGeometry() : Collections.emptyList())
                .navigationSteps(corridor.getNavigationSteps() != null ? corridor.getNavigationSteps() : Collections.emptyList())
                .itinerary(simulatedWaypoints)
                .build();
    }

    private CorridorRouteDTO buildChennaiBengaluruCorridor() {
        List<TripWaypointDTO> waypoints = List.of(
                TripWaypointDTO.builder()
                        .id("wp-cb-0")
                        .name("Chennai Starting Hub (Koyambedu / Poonamallee)")
                        .distanceKmFromStart(0.0)
                        .distanceFromPrevKm(0.0)
                        .latitude(13.0694)
                        .longitude(80.1948)
                        .amenities("Start Hub & Departure Point")
                        .build(),
                TripWaypointDTO.builder()
                        .id("wp-cb-1")
                        .name("Sriperumbudur Industrial Plaza")
                        .distanceKmFromStart(45.0)
                        .distanceFromPrevKm(45.0)
                        .powerOutputKw(22.0)
                        .connectorType("TYPE_2")
                        .pricePerKwh(BigDecimal.valueOf(14.50))
                        .chargerId("chg-1")
                        .latitude(12.9675)
                        .longitude(79.9436)
                        .amenities("Cafes, Restrooms, EV Fast Stalls")
                        .build(),
                TripWaypointDTO.builder()
                        .id("wp-cb-2")
                        .name("Ranipet Highway Plaza Hub")
                        .distanceKmFromStart(110.0)
                        .distanceFromPrevKm(65.0)
                        .powerOutputKw(50.0)
                        .connectorType("CCS_2")
                        .pricePerKwh(BigDecimal.valueOf(18.50))
                        .chargerId("chg-2")
                        .latitude(12.9246)
                        .longitude(79.3339)
                        .amenities("Highway Food Court, Washrooms & Fuel")
                        .build(),
                TripWaypointDTO.builder()
                        .id("wp-cb-3")
                        .name("Vellore Golden Temple Gateway")
                        .distanceKmFromStart(140.0)
                        .distanceFromPrevKm(30.0)
                        .powerOutputKw(22.0)
                        .connectorType("TYPE_2")
                        .pricePerKwh(BigDecimal.valueOf(15.00))
                        .chargerId("chg-3")
                        .latitude(12.9165)
                        .longitude(79.1325)
                        .amenities("Temple Visitor Hub & Coffee Stalls")
                        .build(),
                TripWaypointDTO.builder()
                        .id("wp-cb-4")
                        .name("Vaniyambadi Express Supercharger")
                        .distanceKmFromStart(195.0)
                        .distanceFromPrevKm(55.0)
                        .powerOutputKw(60.0)
                        .connectorType("CCS_2")
                        .pricePerKwh(BigDecimal.valueOf(19.00))
                        .chargerId("chg-4")
                        .latitude(12.6825)
                        .longitude(78.6210)
                        .amenities("Ambur Biryani Dining & Clean Lounges")
                        .build(),
                TripWaypointDTO.builder()
                        .id("wp-cb-5")
                        .name("Krishnagiri Highway Oasis")
                        .distanceKmFromStart(260.0)
                        .distanceFromPrevKm(65.0)
                        .powerOutputKw(60.0)
                        .connectorType("CCS_2")
                        .pricePerKwh(BigDecimal.valueOf(19.50))
                        .chargerId("chg-5")
                        .latitude(12.5186)
                        .longitude(78.2137)
                        .amenities("24/7 Restaurant, Clean Washrooms")
                        .build(),
                TripWaypointDTO.builder()
                        .id("wp-cb-6")
                        .name("Hosur Border Express Hub")
                        .distanceKmFromStart(315.0)
                        .distanceFromPrevKm(55.0)
                        .powerOutputKw(50.0)
                        .connectorType("CCS_2")
                        .pricePerKwh(BigDecimal.valueOf(18.00))
                        .chargerId("chg-6")
                        .latitude(12.7409)
                        .longitude(77.8253)
                        .amenities("Commercial Complex & Metro Access")
                        .build(),
                TripWaypointDTO.builder()
                        .id("wp-cb-7")
                        .name("Bengaluru Silk Board / Electronic City")
                        .distanceKmFromStart(348.0)
                        .distanceFromPrevKm(33.0)
                        .latitude(12.9172)
                        .longitude(77.6228)
                        .amenities("Final Destination Hub")
                        .build()
        );

        return CorridorRouteDTO.builder()
                .id("chennai-bengaluru")
                .title("Chennai to Bengaluru (NH 48)")
                .origin("Chennai, Tamil Nadu")
                .destination("Bengaluru, Karnataka")
                .highwayCode("NH 48")
                .totalDistanceKm(348.0)
                .totalDurationMinutes(360)
                .recommendedStopsCount(2)
                .elevationGainMeters(920)
                .waypoints(waypoints)
                .build();
    }

    private CorridorRouteDTO buildChennaiPondicherryCorridor() {
        List<TripWaypointDTO> waypoints = List.of(
                TripWaypointDTO.builder()
                        .id("wp-cp-0")
                        .name("Chennai ECR Akkarai Tollgate")
                        .distanceKmFromStart(0.0)
                        .distanceFromPrevKm(0.0)
                        .latitude(12.8732)
                        .longitude(80.2452)
                        .amenities("ECR Gateway & Fuel Station")
                        .build(),
                TripWaypointDTO.builder()
                        .id("wp-cp-1")
                        .name("Mahabalipuram Heritage Plaza")
                        .distanceKmFromStart(55.0)
                        .distanceFromPrevKm(55.0)
                        .powerOutputKw(30.0)
                        .connectorType("CCS_2")
                        .pricePerKwh(BigDecimal.valueOf(16.50))
                        .chargerId("chg-1")
                        .latitude(12.6208)
                        .longitude(80.1944)
                        .amenities("Seaside Cafes, Heritage Monuments")
                        .build(),
                TripWaypointDTO.builder()
                        .id("wp-cp-2")
                        .name("Marakkanam Salt Pans Rest Hub")
                        .distanceKmFromStart(105.0)
                        .distanceFromPrevKm(50.0)
                        .powerOutputKw(22.0)
                        .connectorType("TYPE_2")
                        .pricePerKwh(BigDecimal.valueOf(14.50))
                        .chargerId("chg-2")
                        .latitude(12.1950)
                        .longitude(79.9482)
                        .amenities("Scenic Diner & Coconut Groves")
                        .build(),
                TripWaypointDTO.builder()
                        .id("wp-cp-3")
                        .name("Pondicherry White Town Promenade")
                        .distanceKmFromStart(155.0)
                        .distanceFromPrevKm(50.0)
                        .latitude(11.9338)
                        .longitude(79.8354)
                        .amenities("Beachfront Promenade & Boutique Stalls")
                        .build()
        );

        return CorridorRouteDTO.builder()
                .id("chennai-pondicherry")
                .title("Chennai to Pondicherry (Scenic ECR / NH 32)")
                .origin("Chennai, Tamil Nadu")
                .destination("Pondicherry (Puducherry)")
                .highwayCode("ECR / NH 32")
                .totalDistanceKm(155.0)
                .totalDurationMinutes(180)
                .recommendedStopsCount(1)
                .elevationGainMeters(15)
                .waypoints(waypoints)
                .build();
    }

    private CorridorRouteDTO buildChennaiCoimbatoreCorridor() {
        List<TripWaypointDTO> waypoints = List.of(
                TripWaypointDTO.builder()
                        .id("wp-cc-0")
                        .name("Chennai Porur Bypass Gateway")
                        .distanceKmFromStart(0.0)
                        .distanceFromPrevKm(0.0)
                        .latitude(13.0382)
                        .longitude(80.1565)
                        .amenities("Highway Interchange & Fuel")
                        .build(),
                TripWaypointDTO.builder()
                        .id("wp-cc-1")
                        .name("Tindivanam Highway Express Hub")
                        .distanceKmFromStart(125.0)
                        .distanceFromPrevKm(125.0)
                        .powerOutputKw(50.0)
                        .connectorType("CCS_2")
                        .pricePerKwh(BigDecimal.valueOf(18.00))
                        .chargerId("chg-1")
                        .latitude(12.2330)
                        .longitude(79.6508)
                        .amenities("Highway Motel & Food Court")
                        .build(),
                TripWaypointDTO.builder()
                        .id("wp-cc-2")
                        .name("Villupuram Bypass Supercharger")
                        .distanceKmFromStart(165.0)
                        .distanceFromPrevKm(40.0)
                        .powerOutputKw(60.0)
                        .connectorType("CCS_2")
                        .pricePerKwh(BigDecimal.valueOf(18.50))
                        .chargerId("chg-2")
                        .latitude(11.9401)
                        .longitude(79.4861)
                        .amenities("24/7 Dining, Tea Stalls & Fuel")
                        .build(),
                TripWaypointDTO.builder()
                        .id("wp-cc-3")
                        .name("Ulundurpet Toll Plaza")
                        .distanceKmFromStart(205.0)
                        .distanceFromPrevKm(40.0)
                        .powerOutputKw(50.0)
                        .connectorType("CCS_2")
                        .pricePerKwh(BigDecimal.valueOf(18.00))
                        .chargerId("chg-3")
                        .latitude(11.6917)
                        .longitude(79.2905)
                        .amenities("Veg Restaurant & Restrooms")
                        .build(),
                TripWaypointDTO.builder()
                        .id("wp-cc-4")
                        .name("Salem Bypass Ultra Fast Station")
                        .distanceKmFromStart(345.0)
                        .distanceFromPrevKm(140.0)
                        .powerOutputKw(60.0)
                        .connectorType("CCS_2")
                        .pricePerKwh(BigDecimal.valueOf(19.50))
                        .chargerId("chg-4")
                        .latitude(11.6643)
                        .longitude(78.1460)
                        .amenities("Multiplex, Restrooms & Fast Food")
                        .build(),
                TripWaypointDTO.builder()
                        .id("wp-cc-5")
                        .name("Erode Perundurai Hub")
                        .distanceKmFromStart(430.0)
                        .distanceFromPrevKm(85.0)
                        .powerOutputKw(50.0)
                        .connectorType("CCS_2")
                        .pricePerKwh(BigDecimal.valueOf(18.50))
                        .chargerId("chg-5")
                        .latitude(11.2758)
                        .longitude(77.5831)
                        .amenities("Coffee Day & Highway Lounge")
                        .build(),
                TripWaypointDTO.builder()
                        .id("wp-cc-6")
                        .name("Coimbatore Avinashi Gateway")
                        .distanceKmFromStart(505.0)
                        .distanceFromPrevKm(75.0)
                        .latitude(11.0168)
                        .longitude(76.9558)
                        .amenities("Destination Hub & Airport Link")
                        .build()
        );

        return CorridorRouteDTO.builder()
                .id("chennai-coimbatore")
                .title("Chennai to Coimbatore (NH 544 via Salem)")
                .origin("Chennai, Tamil Nadu")
                .destination("Coimbatore, Tamil Nadu")
                .highwayCode("NH 544")
                .totalDistanceKm(505.0)
                .totalDurationMinutes(510)
                .recommendedStopsCount(3)
                .elevationGainMeters(411)
                .waypoints(waypoints)
                .build();
    }

    private TripWaypointDTO cloneWaypoint(TripWaypointDTO source) {
        return TripWaypointDTO.builder()
                .id(source.getId())
                .name(source.getName())
                .distanceKmFromStart(source.getDistanceKmFromStart())
                .distanceFromPrevKm(source.getDistanceFromPrevKm())
                .arrivalSocPercent(source.getArrivalSocPercent())
                .targetDepartureSocPercent(source.getTargetDepartureSocPercent())
                .recommendedChargeMinutes(source.getRecommendedChargeMinutes())
                .powerOutputKw(source.getPowerOutputKw())
                .connectorType(source.getConnectorType())
                .latitude(source.getLatitude())
                .longitude(source.getLongitude())
                .chargerId(source.getChargerId())
                .amenities(source.getAmenities())
                .pricePerKwh(source.getPricePerKwh())
                .isChargingStop(source.getIsChargingStop())
                .build();
    }

    private double roundOneDecimal(double val) {
        return Math.round(val * 10.0) / 10.0;
    }

    private double roundCoordinate(double val) {
        return Math.round(val * 100000.0) / 100000.0;
    }

    private String findNearbyCity(double lat, double lng) {
        for (Map.Entry<String, double[]> entry : CITY_COORDINATES.entrySet()) {
            double[] coords = entry.getValue();
            double dLat = (coords[0] - lat) * 111.0;
            double dLng = (coords[1] - lng) * 111.0 * Math.cos(Math.toRadians(lat));
            double dist = Math.sqrt(dLat * dLat + dLng * dLng);
            if (dist <= 35.0) {
                String raw = entry.getKey();
                return Character.toUpperCase(raw.charAt(0)) + raw.substring(1);
            }
        }
        return null;
    }

    private CorridorRouteDTO buildCustomCorridor(TripPlanRequestDTO request) {
        String origin = (request.getCustomOrigin() != null && !request.getCustomOrigin().isBlank())
                ? request.getCustomOrigin().trim()
                : "Custom Origin";
        String destination = (request.getCustomDestination() != null && !request.getCustomDestination().isBlank())
                ? request.getCustomDestination().trim()
                : "Custom Destination";

        String originLower = origin.toLowerCase();
        String destLower = destination.toLowerCase();
        boolean hasExplicitCoords = request.getOriginLatitude() != null && request.getDestinationLatitude() != null;

        // 1. Check if user requested predefined corridor (when explicit map coordinates weren't supplied)
        if (!hasExplicitCoords) {
            if (originLower.contains("chennai") && (destLower.contains("bengaluru") || destLower.contains("bangalore"))) {
                return enrichPredefinedCorridorWithOsrm(buildChennaiBengaluruCorridor());
            }
            if (originLower.contains("chennai") && (destLower.contains("pondicherry") || destLower.contains("puducherry"))) {
                return enrichPredefinedCorridorWithOsrm(buildChennaiPondicherryCorridor());
            }
            if (originLower.contains("chennai") && destLower.contains("coimbatore")) {
                return enrichPredefinedCorridorWithOsrm(buildChennaiCoimbatoreCorridor());
            }

            // 2. Check if user requested reverse of predefined corridor
            if ((originLower.contains("bengaluru") || originLower.contains("bangalore")) && destLower.contains("chennai")) {
                return enrichPredefinedCorridorWithOsrm(reverseCorridor(buildChennaiBengaluruCorridor()));
            }
            if ((originLower.contains("pondicherry") || originLower.contains("puducherry")) && destLower.contains("chennai")) {
                return enrichPredefinedCorridorWithOsrm(reverseCorridor(buildChennaiPondicherryCorridor()));
            }
            if (originLower.contains("coimbatore") && destLower.contains("chennai")) {
                return enrichPredefinedCorridorWithOsrm(reverseCorridor(buildChennaiCoimbatoreCorridor()));
            }
        }

        // Resolve source & destination coordinates
        double[] c1 = (request.getOriginLatitude() != null && request.getOriginLongitude() != null)
                ? new double[]{request.getOriginLatitude(), request.getOriginLongitude()}
                : findCityCoordinates(origin);

        double[] c2 = (request.getDestinationLatitude() != null && request.getDestinationLongitude() != null)
                ? new double[]{request.getDestinationLatitude(), request.getDestinationLongitude()}
                : findCityCoordinates(destination);

        if (c1 == null && c2 == null && (request.getCustomDistanceKm() == null || request.getCustomDistanceKm() <= 0)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Could not resolve coordinates for source and destination.");
        }

        OsrmRouteProvider.OsrmRouteResult osrmResult = null;
        if (osrmRouteProvider != null && c1 != null && c2 != null) {
            osrmResult = osrmRouteProvider.getRoute(c1[0], c1[1], c2[0], c2[1]);
        }

        if (osrmResult != null && "NO_ROUTE".equalsIgnoreCase(osrmResult.getStatus())) {
            String notice = (osrmResult.getMessage() != null && !osrmResult.getMessage().isBlank())
                    ? osrmResult.getMessage()
                    : "No drivable road route found between these points.";
            return CorridorRouteDTO.builder()
                    .id("custom-" + originLower.replaceAll("[^a-z0-9]", "") + "-to-" + destLower.replaceAll("[^a-z0-9]", ""))
                    .title(origin + " to " + destination)
                    .origin(origin)
                    .destination(destination)
                    .highwayCode("NO ROUTE")
                    .totalDistanceKm(0.0)
                    .totalDurationMinutes(0)
                    .recommendedStopsCount(0)
                    .elevationGainMeters(0)
                    .waypoints(Collections.emptyList())
                    .routeSource("NO_ROUTE")
                    .routeNotice(notice)
                    .encodedPolyline(null)
                    .routeGeometry(Collections.emptyList())
                    .navigationSteps(Collections.emptyList())
                    .build();
        }

        boolean hasCustomDistance = request.getCustomDistanceKm() != null && request.getCustomDistanceKm() > 0;
        double totalDistanceKm;
        int totalDuration;
        String routeSource;
        String routeNotice;
        List<RouteCoordinateDTO> routeGeometry = Collections.emptyList();
        List<NavigationStepDTO> navigationSteps = Collections.emptyList();
        String encodedPolyline = null;

        if (osrmResult != null && osrmResult.isOk()) {
            totalDistanceKm = hasCustomDistance
                    ? roundOneDecimal(request.getCustomDistanceKm())
                    : osrmResult.getDistanceKm();
            totalDuration = hasCustomDistance
                    ? (int) Math.round((totalDistanceKm / 60.0) * 60.0)
                    : osrmResult.getDurationMinutes();
            routeSource = "OSRM";
            routeNotice = osrmResult.getMessage();
            encodedPolyline = osrmResult.getEncodedPolyline();
            routeGeometry = osrmResult.getGeometry();
            navigationSteps = osrmResult.getSteps();
        } else {
            if (hasCustomDistance) {
                totalDistanceKm = roundOneDecimal(request.getCustomDistanceKm());
            } else if (c1 != null && c2 != null) {
                // Road distance circuity multiplier ~1.25x straight line
                totalDistanceKm = roundOneDecimal(calculateHaversineDistanceKm(c1[0], c1[1], c2[0], c2[1]) * 1.25);
            } else {
                totalDistanceKm = 300.0;
            }
            totalDuration = (int) Math.round((totalDistanceKm / 60.0) * 60.0);
            routeSource = "FALLBACK";
            routeNotice = (osrmResult != null && osrmResult.getMessage() != null)
                    ? osrmResult.getMessage() + " Showing estimated corridor route."
                    : "Estimated highway corridor (OSRM route unavailable).";
            if (c1 != null && c2 != null) {
                routeGeometry = List.of(
                        new RouteCoordinateDTO(roundCoordinate(c1[0]), roundCoordinate(c1[1])),
                        new RouteCoordinateDTO(roundCoordinate(c2[0]), roundCoordinate(c2[1]))
                );
            }
        }

        int stopsCount = Math.max(1, (int) Math.round(totalDistanceKm / 40.0));

        List<TripWaypointDTO> waypoints = new ArrayList<>();

        // Origin Node
        waypoints.add(TripWaypointDTO.builder()
                .id("wp-cust-0")
                .name(origin + " (Start Point)")
                .distanceKmFromStart(0.0)
                .distanceFromPrevKm(0.0)
                .latitude(c1 != null ? roundCoordinate(c1[0]) : 13.0827)
                .longitude(c1 != null ? roundCoordinate(c1[1]) : 80.2707)
                .amenities("Departure Hub & Navigation Start")
                .build());

        // Intermediate Hops (sampled directly along OSRM road polyline when available)
        List<double[]> sampledPoints = (osrmResult != null && osrmResult.isOk() && routeGeometry.size() >= 2)
                ? sampleAlongGeometry(routeGeometry, stopsCount)
                : Collections.emptyList();

        double prevDist = 0.0;
        double latStep = (c1 != null && c2 != null) ? (c2[0] - c1[0]) / (stopsCount + 1) : 0.0;
        double lngStep = (c1 != null && c2 != null) ? (c2[1] - c1[1]) / (stopsCount + 1) : 0.0;

        for (int i = 1; i <= stopsCount; i++) {
            double currentDist = roundOneDecimal((totalDistanceKm / (stopsCount + 1)) * i);
            double hop = roundOneDecimal(currentDist - prevDist);
            prevDist = currentDist;

            double wpLat;
            double wpLng;
            if (sampledPoints.size() >= stopsCount) {
                double[] pt = sampledPoints.get(i - 1);
                wpLat = roundCoordinate(pt[0]);
                wpLng = roundCoordinate(pt[1]);
            } else {
                wpLat = (c1 != null) ? roundCoordinate(c1[0] + latStep * i) : 0.0;
                wpLng = (c1 != null) ? roundCoordinate(c1[1] + lngStep * i) : 0.0;
            }

            String nearbyHub = findNearbyCity(wpLat, wpLng);
            String waypointName = (nearbyHub != null && !nearbyHub.equalsIgnoreCase(origin) && !nearbyHub.equalsIgnoreCase(destination))
                    ? nearbyHub + " Highway Supercharger Plaza (" + Math.round(currentDist) + " km)"
                    : origin + " – " + destination + " Highway Plaza " + i + " (" + Math.round(currentDist) + " km)";

            double powerKw = (i % 2 == 0) ? 60.0 : 50.0;
            String amenities = (i % 2 == 0)
                    ? "Highway Food Court, Washrooms & Fuel"
                    : "EV Supercharger Plaza, Cafes & Restrooms";

            waypoints.add(TripWaypointDTO.builder()
                    .id("wp-cust-" + i)
                    .name(waypointName)
                    .distanceKmFromStart(currentDist)
                    .distanceFromPrevKm(hop)
                    .powerOutputKw(powerKw)
                    .connectorType("CCS_2")
                    .pricePerKwh(BigDecimal.valueOf(18.50))
                    .chargerId("chg-" + i)
                    .latitude(wpLat)
                    .longitude(wpLng)
                    .amenities(amenities)
                    .build());
        }

        // Destination Node
        double finalHop = roundOneDecimal(totalDistanceKm - prevDist);
        waypoints.add(TripWaypointDTO.builder()
                .id("wp-cust-" + (stopsCount + 1))
                .name(destination + " (Destination Point)")
                .distanceKmFromStart(totalDistanceKm)
                .distanceFromPrevKm(finalHop)
                .latitude(c2 != null ? roundCoordinate(c2[0]) : 12.9716)
                .longitude(c2 != null ? roundCoordinate(c2[1]) : 77.5946)
                .amenities("Arrival Destination & Local Chargers")
                .build());

        return CorridorRouteDTO.builder()
                .id("custom-" + originLower.replaceAll("[^a-z0-9]", "") + "-to-" + destLower.replaceAll("[^a-z0-9]", ""))
                .title(origin + " to " + destination)
                .origin(origin)
                .destination(destination)
                .highwayCode("OSRM".equals(routeSource) ? "ROAD NETWORK" : "NH EXPRESS")
                .totalDistanceKm(totalDistanceKm)
                .totalDurationMinutes(totalDuration)
                .recommendedStopsCount(stopsCount)
                .elevationGainMeters(180)
                .waypoints(waypoints)
                .routeSource(routeSource)
                .routeNotice(routeNotice)
                .encodedPolyline(encodedPolyline)
                .routeGeometry(routeGeometry)
                .navigationSteps(navigationSteps)
                .build();
    }

    private CorridorRouteDTO enrichPredefinedCorridorWithOsrm(CorridorRouteDTO corridor) {
        if (osrmRouteProvider == null || corridor.getWaypoints() == null || corridor.getWaypoints().size() < 2) {
            return corridor;
        }
        TripWaypointDTO first = corridor.getWaypoints().get(0);
        TripWaypointDTO last = corridor.getWaypoints().get(corridor.getWaypoints().size() - 1);
        if (first.getLatitude() == null || first.getLongitude() == null || last.getLatitude() == null || last.getLongitude() == null) {
            return corridor;
        }
        OsrmRouteProvider.OsrmRouteResult res = osrmRouteProvider.getRoute(
                first.getLatitude(), first.getLongitude(), last.getLatitude(), last.getLongitude()
        );
        if (res.isOk()) {
            corridor.setRouteSource("OSRM");
            corridor.setRouteNotice(res.getMessage());
            corridor.setEncodedPolyline(res.getEncodedPolyline());
            corridor.setRouteGeometry(res.getGeometry());
            corridor.setNavigationSteps(res.getSteps());
        } else {
            corridor.setRouteSource("FALLBACK");
            corridor.setRouteNotice(res.getMessage());
        }
        return corridor;
    }

    private List<double[]> sampleAlongGeometry(List<RouteCoordinateDTO> geometry, int stopsCount) {
        if (geometry == null || geometry.size() < 2 || stopsCount <= 0) {
            return Collections.emptyList();
        }
        double[] cumulative = new double[geometry.size()];
        for (int i = 1; i < geometry.size(); i++) {
            RouteCoordinateDTO prev = geometry.get(i - 1);
            RouteCoordinateDTO curr = geometry.get(i);
            cumulative[i] = cumulative[i - 1] + calculateHaversineDistanceKm(
                    prev.getLat(), prev.getLng(), curr.getLat(), curr.getLng()
            );
        }
        double totalRoad = cumulative[geometry.size() - 1];
        if (totalRoad <= 0.0) {
            return Collections.emptyList();
        }

        List<double[]> sampled = new ArrayList<>(stopsCount);
        int cursor = 0;
        for (int i = 1; i <= stopsCount; i++) {
            double target = (totalRoad / (stopsCount + 1)) * i;
            while (cursor < geometry.size() - 1 && cumulative[cursor] < target) {
                cursor++;
            }
            RouteCoordinateDTO pt = geometry.get(cursor);
            sampled.add(new double[]{pt.getLat(), pt.getLng()});
        }
        return sampled;
    }

    private void validateCoordinatePair(Double lat, Double lng, String label) {
        if (lat == null && lng == null) return;
        if (lat == null || lng == null || !OsrmRouteProvider.isValidCoordinate(lat, lng)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, label + " coordinates are invalid. Provide latitude in [-90, 90] and longitude in [-180, 180].");
        }
    }

    private CorridorRouteDTO reverseCorridor(CorridorRouteDTO original) {
        List<TripWaypointDTO> origWaypoints = original.getWaypoints();
        List<TripWaypointDTO> reversedWaypoints = new ArrayList<>();
        double totalDist = original.getTotalDistanceKm();

        for (int i = origWaypoints.size() - 1; i >= 0; i--) {
            TripWaypointDTO orig = origWaypoints.get(i);
            double distFromStart = roundOneDecimal(totalDist - orig.getDistanceKmFromStart());
            double distFromPrev = (reversedWaypoints.isEmpty())
                    ? 0.0
                    : roundOneDecimal(distFromStart - reversedWaypoints.get(reversedWaypoints.size() - 1).getDistanceKmFromStart());

            TripWaypointDTO wp = cloneWaypoint(orig);
            wp.setId("rev-" + orig.getId());
            wp.setDistanceKmFromStart(distFromStart);
            wp.setDistanceFromPrevKm(distFromPrev);
            reversedWaypoints.add(wp);
        }

        return CorridorRouteDTO.builder()
                .id("rev-" + original.getId())
                .title(original.getDestination() + " to " + original.getOrigin() + " (" + original.getHighwayCode() + ")")
                .origin(original.getDestination())
                .destination(original.getOrigin())
                .highwayCode(original.getHighwayCode())
                .totalDistanceKm(totalDist)
                .totalDurationMinutes(original.getTotalDurationMinutes())
                .recommendedStopsCount(original.getRecommendedStopsCount())
                .elevationGainMeters(original.getElevationGainMeters())
                .waypoints(reversedWaypoints)
                .build();
    }

    private double[] findCityCoordinates(String cityName) {
        if (cityName == null || cityName.isBlank()) return null;
        String clean = cityName.trim().toLowerCase();
        for (Map.Entry<String, double[]> entry : CITY_COORDINATES.entrySet()) {
            if (clean.contains(entry.getKey()) || entry.getKey().contains(clean)) {
                return entry.getValue();
            }
        }
        return null;
    }

    private double calculateHaversineDistanceKm(double lat1, double lon1, double lat2, double lon2) {
        final int R = 6371;
        double latDistance = Math.toRadians(lat2 - lat1);
        double lonDistance = Math.toRadians(lon2 - lon1);
        double a = Math.sin(latDistance / 2) * Math.sin(latDistance / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(lonDistance / 2) * Math.sin(lonDistance / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    }
}
