package com.chargeshare.charger.controller;

import com.chargeshare.charger.dto.*;
import com.chargeshare.charger.service.ChargerService;
import com.chargeshare.security.UserPrincipal;
import com.chargeshare.user.dto.ApiResponse;
import com.chargeshare.vehicle.entity.ConnectorType;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Slf4j
@RestController
@RequestMapping("/api/v1/chargers")
@RequiredArgsConstructor
public class ChargerController {

    private final ChargerService chargerService;

    /**
     * Geo-spatial search for nearby chargers with Haversine distance and filters.
     * Publicly accessible for driver discovery. Results cached in Redis with a 5-min TTL.
     */
    @GetMapping("/nearby")
    public ResponseEntity<ApiResponse<List<ChargerResponseDTO>>> getNearbyChargers(
            @RequestParam(required = false) Double lat,
            @RequestParam(required = false) Double latitude,
            @RequestParam(required = false) Double lng,
            @RequestParam(required = false) Double lon,
            @RequestParam(required = false) Double longitude,
            @RequestParam(defaultValue = "15.0") double radiusKm,
            @RequestParam(required = false) ConnectorType connectorType,
            @RequestParam(required = false) Double minPowerKw,
            @RequestParam(required = false) Double maxPrice
    ) {
        double resolvedLat = lat != null ? lat : (latitude != null ? latitude : 13.0827);
        double resolvedLng = lng != null ? lng : (longitude != null ? longitude : (lon != null ? lon : 80.2707));

        List<ChargerResponseDTO> chargers = chargerService.findNearbyChargers(
                resolvedLat, resolvedLng, radiusKm, connectorType, minPowerKw, maxPrice
        );
        return ResponseEntity.ok(ApiResponse.ok(chargers, "Nearby chargers retrieved successfully"));
    }

    /**
     * Retrieve charger details by ID, including slots, quiet hours, and calculated distance.
     * Publicly accessible.
     */
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<ChargerResponseDTO>> getChargerById(
            @PathVariable String id,
            @RequestParam(required = false) Double userLat,
            @RequestParam(required = false) Double userLng
    ) {
        ChargerResponseDTO charger = chargerService.getChargerById(id, userLat, userLng);
        return ResponseEntity.ok(ApiResponse.ok(charger, "Charger details retrieved successfully"));
    }

    /**
     * Register a new charger listing (Host only).
     */
    @PostMapping
    @PreAuthorize("hasAnyRole('HOST', 'ADMIN')")
    public ResponseEntity<ApiResponse<ChargerResponseDTO>> registerCharger(
            @Valid @RequestBody ChargerCreateRequestDTO request,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        ChargerResponseDTO created = chargerService.registerCharger(request, principal.getUsername());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(created, "Charger registered successfully"));
    }

    /**
     * Update availability operating windows and quiet hours for a charger.
     * Only the host who created the charger can update it.
     */
    @PutMapping("/{id}/availability")
    @PreAuthorize("hasAnyRole('HOST', 'ADMIN')")
    public ResponseEntity<ApiResponse<ChargerResponseDTO>> updateAvailability(
            @PathVariable String id,
            @Valid @RequestBody AvailabilityUpdateRequestDTO request,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        ChargerResponseDTO updated = chargerService.updateAvailability(id, request, principal.getUsername());
        return ResponseEntity.ok(ApiResponse.ok(updated, "Availability updated successfully"));
    }

    /**
     * Fully update all details and quiet hours for an existing charger listing.
     * Only the host who created the charger can update it.
     */
    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('HOST', 'ADMIN')")
    public ResponseEntity<ApiResponse<ChargerResponseDTO>> updateCharger(
            @PathVariable String id,
            @Valid @RequestBody ChargerCreateRequestDTO request,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        ChargerResponseDTO updated = chargerService.updateCharger(id, request, principal.getUsername());
        return ResponseEntity.ok(ApiResponse.ok(updated, "Charger updated successfully"));
    }

    /**
     * Update operational status of charger (e.g. AVAILABLE vs OFFLINE / PAUSED).
     * Only the host who created the charger can update it.
     */
    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('HOST', 'ADMIN')")
    public ResponseEntity<ApiResponse<ChargerResponseDTO>> updateChargerStatus(
            @PathVariable String id,
            @RequestBody java.util.Map<String, String> body,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        String statusStr = body != null ? body.get("status") : null;
        com.chargeshare.charger.entity.ChargerStatus status = com.chargeshare.charger.entity.ChargerStatus.fromString(statusStr);
        ChargerResponseDTO updated = chargerService.updateChargerStatus(id, status, principal.getUsername());
        return ResponseEntity.ok(ApiResponse.ok(updated, "Charger status updated successfully"));
    }

    /**
     * Delete a charger listing.
     * Only the host who created the charger can delete it.
     */
    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('HOST', 'ADMIN')")
    public ResponseEntity<ApiResponse<Void>> deleteCharger(
            @PathVariable String id,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        chargerService.deleteCharger(id, principal.getUsername());
        return ResponseEntity.ok(ApiResponse.ok(null, "Charger deleted successfully"));
    }

    /**
     * Get all charger listings owned by the logged-in host.
     */
    @GetMapping("/my-listings")
    @PreAuthorize("hasAnyRole('HOST', 'ADMIN')")
    public ResponseEntity<ApiResponse<List<ChargerResponseDTO>>> getMyListings(
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        List<ChargerResponseDTO> listings = chargerService.getHostChargers(principal.getUsername());
        return ResponseEntity.ok(ApiResponse.ok(listings, "Host charger listings retrieved successfully"));
    }

    /**
     * Get host dashboard summary metrics (total chargers, active, bookings, earnings).
     */
    @GetMapping("/host-dashboard")
    @PreAuthorize("hasAnyRole('HOST', 'ADMIN')")
    public ResponseEntity<ApiResponse<HostDashboardDTO>> getHostDashboard(
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        HostDashboardDTO dashboard = chargerService.getHostDashboard(principal.getUsername());
        return ResponseEntity.ok(ApiResponse.ok(dashboard, "Host dashboard data retrieved successfully"));
    }
}

