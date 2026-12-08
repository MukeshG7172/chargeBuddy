package com.chargeshare.trip.service;

import com.chargeshare.charger.entity.ChargerStatus;
import com.chargeshare.charger.repository.ChargerRepository;
import com.chargeshare.exception.ApiException;
import com.chargeshare.trip.dto.CorridorRouteDTO;
import com.chargeshare.trip.dto.NavigationStepDTO;
import com.chargeshare.trip.dto.RouteCoordinateDTO;
import com.chargeshare.trip.dto.TripPlanRequestDTO;
import com.chargeshare.trip.dto.TripPlanResponseDTO;
import com.chargeshare.trip.planner.OsrmRouteProvider;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

import java.util.Collections;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
public class TripServiceUnitTest {

    @Mock
    private ChargerRepository chargerRepository;

    private TripService tripService;

    @BeforeEach
    void setUp() {
        tripService = new TripService(chargerRepository);
    }

    @Test
    @DisplayName("getCorridors should return all 3 major highway routes")
    void testGetCorridors() {
        List<CorridorRouteDTO> corridors = tripService.getCorridors();
        assertNotNull(corridors);
        assertEquals(3, corridors.size());

        List<String> ids = corridors.stream().map(CorridorRouteDTO::getId).toList();
        assertTrue(ids.contains("chennai-bengaluru"));
        assertTrue(ids.contains("chennai-pondicherry"));
        assertTrue(ids.contains("chennai-coimbatore"));
    }

    @Test
    @DisplayName("planTrip should calculate battery depletion and schedule required fast-charge stops")
    void testPlanTripWithStops() {
        when(chargerRepository.findTop10ByStatusOrderByCreatedAtAsc(ChargerStatus.AVAILABLE)).thenReturn(Collections.emptyList());

        TripPlanRequestDTO request = TripPlanRequestDTO.builder()
                .corridorId("chennai-bengaluru")
                .vehicleModel("Tata Nexon EV")
                .batteryCapacityKwh(40.5)
                .startSocPercent(85.0)
                .consumptionWhPerKm(140.0)
                .minSafetySocPercent(15.0)
                .build();

        TripPlanResponseDTO response = tripService.planTrip(request);

        assertNotNull(response);
        assertEquals("chennai-bengaluru", response.getCorridorId());
        assertEquals(348.0, response.getTotalDistanceKm());
        assertTrue(response.getEstimatedTravelTimeMinutes() > 300);
        assertTrue(response.getFinalArrivalSocPercent() >= 15.0);
        assertTrue(response.getIsFeasibleWithoutStranding());
        assertNotNull(response.getItinerary());
        assertEquals(8, response.getItinerary().size());

        // Check that at least one stop has isChargingStop = true
        long chargingStops = response.getItinerary().stream()
                .filter(w -> Boolean.TRUE.equals(w.getIsChargingStop()))
                .count();
        assertTrue(chargingStops >= 1, "At least one charging stop should be scheduled for a 348km route on a 40.5kWh battery");
    }

    @Test
    @DisplayName("planTrip with high battery capacity should succeed with 0 stops")
    void testPlanTripHighCapacityShortCorridor() {
        when(chargerRepository.findTop10ByStatusOrderByCreatedAtAsc(ChargerStatus.AVAILABLE)).thenReturn(Collections.emptyList());

        // BYD Seal or large battery 82.5 kWh on short 155km Pondicherry route
        TripPlanRequestDTO request = TripPlanRequestDTO.builder()
                .corridorId("chennai-pondicherry")
                .vehicleModel("BYD Seal")
                .batteryCapacityKwh(82.5)
                .startSocPercent(95.0)
                .consumptionWhPerKm(130.0)
                .minSafetySocPercent(15.0)
                .build();

        TripPlanResponseDTO response = tripService.planTrip(request);

        assertNotNull(response);
        assertEquals(155.0, response.getTotalDistanceKm());
        assertTrue(response.getIsFeasibleWithoutStranding());
        assertTrue(response.getFinalArrivalSocPercent() > 60.0);
        assertEquals(0, response.getTotalChargingTimeMinutes());
    }

    @Test
    @DisplayName("planTrip with custom origin and destination should dynamically calculate route and waypoints")
    void testPlanTripCustomOriginDestination() {
        when(chargerRepository.findTop10ByStatusOrderByCreatedAtAsc(ChargerStatus.AVAILABLE)).thenReturn(Collections.emptyList());

        TripPlanRequestDTO request = TripPlanRequestDTO.builder()
                .customOrigin("Madurai")
                .customDestination("Chennai")
                .customDistanceKm(460.0)
                .vehicleModel("Tata Nexon EV")
                .batteryCapacityKwh(40.5)
                .startSocPercent(90.0)
                .consumptionWhPerKm(140.0)
                .minSafetySocPercent(15.0)
                .build();

        TripPlanResponseDTO response = tripService.planTrip(request);

        assertNotNull(response);
        assertEquals(460.0, response.getTotalDistanceKm());
        assertEquals("Madurai", response.getOrigin());
        assertEquals("Chennai", response.getDestination());
        assertNotNull(response.getItinerary());
        assertTrue(response.getItinerary().size() >= 5);
        assertTrue(response.getTotalChargingTimeMinutes() > 0);
    }

    @Test
    @DisplayName("planTrip with reverse of predefined corridor should invert waypoints accurately")
    void testPlanTripReverseCorridor() {
        when(chargerRepository.findTop10ByStatusOrderByCreatedAtAsc(ChargerStatus.AVAILABLE)).thenReturn(Collections.emptyList());

        TripPlanRequestDTO request = TripPlanRequestDTO.builder()
                .customOrigin("Bengaluru")
                .customDestination("Chennai")
                .vehicleModel("Tata Nexon EV")
                .batteryCapacityKwh(40.5)
                .startSocPercent(85.0)
                .build();

        TripPlanResponseDTO response = tripService.planTrip(request);

        assertNotNull(response);
        assertEquals(348.0, response.getTotalDistanceKm());
        assertTrue(response.getItinerary().get(0).getName().contains("Bengaluru"));
        assertTrue(response.getItinerary().get(response.getItinerary().size() - 1).getName().contains("Chennai"));
    }

    @Test
    @DisplayName("planTrip with exact coordinates from map selection should compute distance and interpolate waypoints")
    void testPlanTripWithMapCoordinates() {
        when(chargerRepository.findTop10ByStatusOrderByCreatedAtAsc(ChargerStatus.AVAILABLE)).thenReturn(Collections.emptyList());

        // E.g. Coimbatore (11.0168, 76.9558) to Madurai (9.9252, 78.1198)
        TripPlanRequestDTO request = TripPlanRequestDTO.builder()
                .customOrigin("Coimbatore Central")
                .customDestination("Madurai Meenakshi Hub")
                .originLatitude(11.0168)
                .originLongitude(76.9558)
                .destinationLatitude(9.9252)
                .destinationLongitude(78.1198)
                .vehicleModel("Tata Nexon EV")
                .batteryCapacityKwh(40.5)
                .startSocPercent(85.0)
                .consumptionWhPerKm(140.0)
                .minSafetySocPercent(15.0)
                .build();

        TripPlanResponseDTO response = tripService.planTrip(request);

        assertNotNull(response);
        assertTrue(response.getTotalDistanceKm() > 180.0 && response.getTotalDistanceKm() < 300.0,
                "Coimbatore to Madurai highway road distance should be ~210-260km");
        assertEquals("Coimbatore Central", response.getOrigin());
        assertEquals("Madurai Meenakshi Hub", response.getDestination());
        assertNotNull(response.getItinerary());
        assertFalse(response.getItinerary().isEmpty());

        // Verify that intermediate waypoints have real interpolated coordinates
        var originWp = response.getItinerary().get(0);
        assertEquals(11.0168, originWp.getLatitude(), 0.001);
        assertEquals(76.9558, originWp.getLongitude(), 0.001);

        var destWp = response.getItinerary().get(response.getItinerary().size() - 1);
        assertEquals(9.9252, destWp.getLatitude(), 0.001);
        assertEquals(78.1198, destWp.getLongitude(), 0.001);

        // Verify intermediate waypoint coordinates are between origin and destination
        if (response.getItinerary().size() > 2) {
            var midWp = response.getItinerary().get(1);
            assertNotNull(midWp.getLatitude());
            assertNotNull(midWp.getLongitude());
            assertTrue(midWp.getLatitude() > 9.9 && midWp.getLatitude() < 11.1);
        }
    }

    @Test
    @DisplayName("planTrip should use OSRM road geometry, distance, duration, and steps when available")
    void testPlanTripWithOsrmRouteProvider() {
        when(chargerRepository.findTop10ByStatusOrderByCreatedAtAsc(ChargerStatus.AVAILABLE)).thenReturn(Collections.emptyList());

        List<RouteCoordinateDTO> roadPoints = List.of(
                new RouteCoordinateDTO(13.0827, 80.2707),
                new RouteCoordinateDTO(12.9675, 79.9436),
                new RouteCoordinateDTO(12.8342, 79.7036),
                new RouteCoordinateDTO(12.9165, 79.1325)
        );
        List<NavigationStepDTO> steps = List.of(
                NavigationStepDTO.builder().instruction("Start on NH 48").distanceKm(12.0).durationMinutes(15).build(),
                NavigationStepDTO.builder().instruction("Arrive at destination").distanceKm(0.0).durationMinutes(0).build()
        );
        OsrmRouteProvider stubProvider = new OsrmRouteProvider() {
            @Override
            public OsrmRouteResult getRoute(double originLat, double originLng, double destLat, double destLng) {
                return OsrmRouteResult.builder()
                        .status("OK")
                        .message("Live road-network route calculated via OSRM")
                        .distanceKm(142.4)
                        .durationMinutes(165)
                        .encodedPolyline("mockEncodedPolyline")
                        .geometry(roadPoints)
                        .steps(steps)
                        .build();
            }
        };

        TripService osrmTripService = new TripService(chargerRepository, stubProvider);
        TripPlanRequestDTO request = TripPlanRequestDTO.builder()
                .corridorId("custom")
                .customOrigin("Chennai")
                .customDestination("Vellore")
                .originLatitude(13.0827)
                .originLongitude(80.2707)
                .destinationLatitude(12.9165)
                .destinationLongitude(79.1325)
                .batteryCapacityKwh(40.5)
                .startSocPercent(50.0)
                .consumptionWhPerKm(140.0)
                .minSafetySocPercent(15.0)
                .build();

        TripPlanResponseDTO response = osrmTripService.planTrip(request);

        assertEquals("OSRM", response.getRouteSource());
        assertEquals(142.4, response.getTotalDistanceKm());
        assertEquals(165, response.getEstimatedDriveTimeMinutes());
        assertEquals(4, response.getRouteGeometry().size());
        assertEquals(2, response.getNavigationSteps().size());
        assertEquals("mockEncodedPolyline", response.getEncodedPolyline());
        assertTrue(response.getEstimatedTravelTimeMinutes() >= 165);
    }

    @Test
    @DisplayName("planTrip should gracefully fall back to corridor estimate when OSRM fails")
    void testPlanTripFallbackWhenOsrmUnavailable() {
        when(chargerRepository.findTop10ByStatusOrderByCreatedAtAsc(ChargerStatus.AVAILABLE)).thenReturn(Collections.emptyList());

        OsrmRouteProvider unavailableProvider = new OsrmRouteProvider() {
            @Override
            public OsrmRouteResult getRoute(double originLat, double originLng, double destLat, double destLng) {
                return OsrmRouteResult.failure("UNAVAILABLE", "OSRM service timed out");
            }
        };

        TripService osrmTripService = new TripService(chargerRepository, unavailableProvider);
        TripPlanRequestDTO request = TripPlanRequestDTO.builder()
                .corridorId("custom")
                .customOrigin("Chennai")
                .customDestination("Vellore")
                .originLatitude(13.0827)
                .originLongitude(80.2707)
                .destinationLatitude(12.9165)
                .destinationLongitude(79.1325)
                .build();

        TripPlanResponseDTO response = osrmTripService.planTrip(request);

        assertEquals("FALLBACK", response.getRouteSource());
        assertNotNull(response.getRouteNotice());
        assertTrue(response.getTotalDistanceKm() > 100.0);
        assertFalse(response.getItinerary().isEmpty());
    }

    @Test
    @DisplayName("planTrip should reject out-of-range coordinates with 400 Bad Request")
    void testPlanTripInvalidCoordinatesThrows() {
        TripPlanRequestDTO badRequest = TripPlanRequestDTO.builder()
                .customOrigin("Invalid")
                .customDestination("Vellore")
                .originLatitude(120.0)
                .originLongitude(80.27)
                .destinationLatitude(12.91)
                .destinationLongitude(79.13)
                .build();

        ApiException ex = assertThrows(ApiException.class, () -> tripService.planTrip(badRequest));
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatus());
    }

    @Test
    @DisplayName("planTrip should return NO_ROUTE with empty itinerary when OSRM finds no drivable route")
    void testPlanTripNoRouteReturnsNoStopRecommendation() {
        OsrmRouteProvider noRouteProvider = new OsrmRouteProvider() {
            @Override
            public OsrmRouteResult getRoute(double originLat, double originLng, double destLat, double destLng) {
                return OsrmRouteResult.failure("NO_ROUTE", "No drivable road route found between these points.");
            }
        };

        TripService osrmTripService = new TripService(chargerRepository, noRouteProvider);
        TripPlanRequestDTO request = TripPlanRequestDTO.builder()
                .corridorId("custom")
                .customOrigin("Chennai")
                .customDestination("Island")
                .originLatitude(13.0827)
                .originLongitude(80.2707)
                .destinationLatitude(11.6234)
                .destinationLongitude(92.7265)
                .build();

        TripPlanResponseDTO response = osrmTripService.planTrip(request);

        assertEquals("NO_ROUTE", response.getRouteSource());
        assertEquals(0.0, response.getTotalDistanceKm());
        assertEquals(0, response.getTotalChargingTimeMinutes());
        assertFalse(response.getIsFeasibleWithoutStranding());
        assertNotNull(response.getItinerary());
        assertTrue(response.getItinerary().isEmpty());
        assertNotNull(response.getRouteGeometry());
        assertTrue(response.getRouteGeometry().isEmpty());
        assertTrue(response.getAdvice().contains("No stop recommendation available"));
    }
}

