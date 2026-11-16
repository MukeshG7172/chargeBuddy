package com.chargeshare.trip.controller;

import com.chargeshare.trip.dto.CorridorRouteDTO;
import com.chargeshare.trip.dto.TripPlanRequestDTO;
import com.chargeshare.trip.dto.TripPlanResponseDTO;
import com.chargeshare.trip.service.TripService;
import com.chargeshare.user.dto.ApiResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Slf4j
@RestController
@RequestMapping("/api/v1/trips")
@RequiredArgsConstructor
public class TripController {

    private final TripService tripService;

    /**
     * Get list of major pre-configured EV highway corridors.
     */
    @GetMapping("/corridors")
    public ResponseEntity<ApiResponse<List<CorridorRouteDTO>>> getCorridors() {
        log.info("API: GET /api/v1/trips/corridors");
        List<CorridorRouteDTO> corridors = tripService.getCorridors();
        return ResponseEntity.ok(ApiResponse.success("Highway corridors retrieved successfully", corridors));
    }

    /**
     * Get details for a specific highway corridor.
     */
    @GetMapping("/corridors/{id}")
    public ResponseEntity<ApiResponse<CorridorRouteDTO>> getCorridorById(@PathVariable String id) {
        log.info("API: GET /api/v1/trips/corridors/{}", id);
        return tripService.getCorridorById(id)
                .map(corridor -> ResponseEntity.ok(ApiResponse.success("Corridor retrieved successfully", corridor)))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    /**
     * Dynamically simulate battery depletion, safe charging stops, and energy costs.
     */
    @PostMapping("/plan")
    public ResponseEntity<ApiResponse<TripPlanResponseDTO>> planTrip(@RequestBody(required = false) TripPlanRequestDTO request) {
        if (request == null) {
            request = new TripPlanRequestDTO();
        }
        log.info("API: POST /api/v1/trips/plan corridor={}, startSoC={}",
                request.getCorridorId(), request.getStartSocPercent());

        TripPlanResponseDTO plan = tripService.planTrip(request);
        return ResponseEntity.ok(ApiResponse.success("Trip route planned successfully", plan));
    }
}
