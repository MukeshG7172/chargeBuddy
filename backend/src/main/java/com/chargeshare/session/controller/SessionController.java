package com.chargeshare.session.controller;

import com.chargeshare.user.dto.ApiResponse;
import com.chargeshare.security.UserPrincipal;
import com.chargeshare.session.dto.SessionTelemetryDTO;
import com.chargeshare.session.dto.StopSessionResponseDTO;
import com.chargeshare.session.service.SessionService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@Slf4j
@RestController
@RequestMapping("/api/v1/sessions")
@RequiredArgsConstructor
public class SessionController {

    private final SessionService sessionService;

    /**
     * Get active charging session telemetry for the authenticated user.
     * Optionally filtered by bookingId.
     */
    @GetMapping("/active")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<SessionTelemetryDTO>> getActiveSession(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) String bookingId) {

        log.info("API: GET /api/v1/sessions/active requested by user {}, bookingId={}", principal.getId(), bookingId);
        SessionTelemetryDTO telemetry = sessionService.getActiveSession(principal, bookingId);
        return ResponseEntity.ok(ApiResponse.success("Active charging session telemetry", telemetry));
    }

    /**
     * Get charging session telemetry by session ID.
     */
    @GetMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<SessionTelemetryDTO>> getSessionById(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable String id) {

        log.info("API: GET /api/v1/sessions/{} requested by user {}", id, principal.getId());
        SessionTelemetryDTO telemetry = sessionService.getSessionById(principal, id);
        return ResponseEntity.ok(ApiResponse.success("Session telemetry retrieved", telemetry));
    }

    /**
     * Start/activate charging session for a verified booking.
     */
    @PostMapping("/start/{bookingId}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<SessionTelemetryDTO>> startSession(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable String bookingId) {

        log.info("API: POST /api/v1/sessions/start/{} requested by user {}", bookingId, principal.getId());
        SessionTelemetryDTO telemetry = sessionService.startSessionByBookingId(principal, bookingId);
        return ResponseEntity.ok(ApiResponse.success("Charging session started successfully. Relay engaged.", telemetry));
    }

    /**
     * Stop charging session and finalize billing.
     */
    @PostMapping("/{id}/stop")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<StopSessionResponseDTO>> stopSession(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable String id) {

        log.info("API: POST /api/v1/sessions/{}/stop requested by user {}", id, principal.getId());
        StopSessionResponseDTO result = sessionService.stopSession(principal, id);
        return ResponseEntity.ok(ApiResponse.success("Charging session stopped successfully. Relay disengaged.", result));
    }

    /**
     * Pause charging relay.
     */
    @PostMapping("/{id}/pause")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<SessionTelemetryDTO>> pauseSession(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable String id) {

        log.info("API: POST /api/v1/sessions/{}/pause requested by user {}", id, principal.getId());
        SessionTelemetryDTO telemetry = sessionService.pauseSession(principal, id);
        return ResponseEntity.ok(ApiResponse.success("Charging session paused. Relay paused.", telemetry));
    }

    /**
     * Resume charging relay.
     */
    @PostMapping("/{id}/resume")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<SessionTelemetryDTO>> resumeSession(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable String id) {

        log.info("API: POST /api/v1/sessions/{}/resume requested by user {}", id, principal.getId());
        SessionTelemetryDTO telemetry = sessionService.resumeSession(principal, id);
        return ResponseEntity.ok(ApiResponse.success("Charging session resumed. Relay active.", telemetry));
    }
}
