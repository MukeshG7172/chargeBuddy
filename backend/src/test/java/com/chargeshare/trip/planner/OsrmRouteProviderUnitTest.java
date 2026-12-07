package com.chargeshare.trip.planner;

import com.chargeshare.trip.dto.RouteCoordinateDTO;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

public class OsrmRouteProviderUnitTest {

    @Test
    @DisplayName("decodePolyline should decode standard precision-5 polyline coordinates")
    void testDecodePolyline() {
        // Classic Google/OSRM polyline example: (38.5, -120.2), (40.7, -120.95), (43.252, -126.453)
        List<RouteCoordinateDTO> points = OsrmRouteProvider.decodePolyline("_p~iF~ps|U_ulLnnqC_mqNvxq`@");
        assertEquals(3, points.size());
        assertEquals(38.5, points.get(0).getLat(), 0.001);
        assertEquals(-120.2, points.get(0).getLng(), 0.001);
        assertEquals(40.7, points.get(1).getLat(), 0.001);
        assertEquals(-120.95, points.get(1).getLng(), 0.001);
        assertEquals(43.252, points.get(2).getLat(), 0.001);
        assertEquals(-126.453, points.get(2).getLng(), 0.001);
    }

    @Test
    @DisplayName("parseOsrmResponse should decode geometry and extract turn-by-turn steps")
    void testParseOsrmResponseSuccess() {
        String sampleJson = """
                {
                  "code": "Ok",
                  "routes": [
                    {
                      "distance": 146500.0,
                      "duration": 8400.0,
                      "geometry": "_p~iF~ps|U_ulLnnqC_mqNvxq`@",
                      "legs": [
                        {
                          "steps": [
                            {
                              "distance": 1200.0,
                              "duration": 90.0,
                              "name": "Poonamallee High Road",
                              "maneuver": {
                                "type": "depart",
                                "modifier": "straight",
                                "location": [80.2707, 13.0827]
                              }
                            },
                            {
                              "distance": 145300.0,
                              "duration": 8310.0,
                              "name": "NH 48",
                              "maneuver": {
                                "type": "turn",
                                "modifier": "left",
                                "location": [79.9436, 12.9675]
                              }
                            },
                            {
                              "distance": 0.0,
                              "duration": 0.0,
                              "name": "",
                              "maneuver": {
                                "type": "arrive",
                                "location": [79.1325, 12.9165]
                              }
                            }
                          ]
                        }
                      ]
                    }
                  ]
                }
                """;

        OsrmRouteProvider provider = new OsrmRouteProvider();
        OsrmRouteProvider.OsrmRouteResult result = provider.parseOsrmResponse(sampleJson);

        assertTrue(result.isOk());
        assertEquals("OK", result.getStatus());
        assertEquals(146.5, result.getDistanceKm());
        assertEquals(140, result.getDurationMinutes());
        assertEquals(3, result.getGeometry().size());
        assertEquals(3, result.getSteps().size());
        assertEquals("Start on Poonamallee High Road", result.getSteps().get(0).getInstruction());
        assertEquals("Turn left onto NH 48", result.getSteps().get(1).getInstruction());
        assertEquals("Arrive at destination", result.getSteps().get(2).getInstruction());
    }

    @Test
    @DisplayName("getRoute should reject invalid coordinates without making network calls")
    void testInvalidCoordinates() {
        OsrmRouteProvider provider = new OsrmRouteProvider();
        var badLat = provider.getRoute(95.0, 80.27, 12.91, 79.13);
        assertFalse(badLat.isOk());
        assertEquals("INVALID_COORDINATES", badLat.getStatus());

        var badLng = provider.getRoute(13.08, -200.0, 12.91, 79.13);
        assertFalse(badLng.isOk());
        assertEquals("INVALID_COORDINATES", badLng.getStatus());

        var nanCoord = provider.getRoute(Double.NaN, 80.27, 12.91, 79.13);
        assertFalse(nanCoord.isOk());
        assertEquals("INVALID_COORDINATES", nanCoord.getStatus());
    }

    @Test
    @DisplayName("parseOsrmResponse and network failures should degrade gracefully")
    void testNoRouteAndUnavailable() {
        OsrmRouteProvider noRouteProvider = new OsrmRouteProvider() {
            @Override
            protected String executeGet(String url) {
                return "{\"code\":\"NoRoute\",\"message\":\"Impossible route between points\"}";
            }
        };
        var noRoute = noRouteProvider.getRoute(13.08, 80.27, 12.91, 79.13);
        assertFalse(noRoute.isOk());
        assertEquals("NO_ROUTE", noRoute.getStatus());

        OsrmRouteProvider failingProvider = new OsrmRouteProvider() {
            @Override
            protected String executeGet(String url) {
                throw new RuntimeException("Connection timed out");
            }
        };
        var failed = failingProvider.getRoute(13.08, 80.27, 12.91, 79.13);
        assertFalse(failed.isOk());
        assertEquals("UNAVAILABLE", failed.getStatus());
    }
}
