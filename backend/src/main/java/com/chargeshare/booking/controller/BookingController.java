package com.chargeshare.booking.controller;

import com.chargeshare.booking.dto.*;
import com.chargeshare.booking.service.BookingService;
import com.chargeshare.security.UserPrincipal;
import com.chargeshare.user.dto.ApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@Slf4j
@RestController
@RequestMapping("/api/v1/bookings")
@RequiredArgsConstructor
public class BookingController {

    private final BookingService bookingService;

    /**
     * Reserve an EV charging slot with concurrency protection and 6-digit handshake OTP generation.
     */
    @PostMapping
    @PreAuthorize("hasAnyRole('DRIVER', 'ADMIN')")
    public ResponseEntity<ApiResponse<BookingResponseDTO>> createBooking(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody BookingCreateRequestDTO request) {

        log.info("API: POST /api/v1/bookings requested by user {}", principal.getId());
        BookingResponseDTO response = bookingService.createBooking(principal, request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Charging slot reserved successfully. Show your 6-digit PIN on arrival.", response));
    }

    /**
     * Get all active and past bookings for the current driver.
     */
    @GetMapping("/my-bookings")
    @PreAuthorize("hasAnyRole('DRIVER', 'ADMIN')")
    public ResponseEntity<ApiResponse<List<BookingResponseDTO>>> getMyBookings(
            @AuthenticationPrincipal UserPrincipal principal) {

        log.info("API: GET /api/v1/bookings/my-bookings requested by user {}", principal.getId());
        List<BookingResponseDTO> bookings = bookingService.getMyBookings(principal);
        return ResponseEntity.ok(ApiResponse.success("Driver bookings retrieved", bookings));
    }

    /**
     * Get all bookings for chargers owned by the currently authenticated host,
     * optionally filtered by a specific charger ID.
     */
    @GetMapping("/host-bookings")
    @PreAuthorize("hasAnyRole('HOST', 'ADMIN')")
    public ResponseEntity<ApiResponse<List<BookingResponseDTO>>> getHostBookings(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) String chargerId,
            @RequestParam(required = false, defaultValue = "false") boolean upcomingOnly) {

        log.info("API: GET /api/v1/bookings/host-bookings requested by host {}, chargerId: {}, upcomingOnly: {}",
                principal.getId(), chargerId, upcomingOnly);
        List<BookingResponseDTO> bookings = bookingService.getHostBookings(principal, chargerId, upcomingOnly);
        return ResponseEntity.ok(ApiResponse.success("Host bookings retrieved", bookings));
    }

    /**
     * Get booking pass / ticket by ID.
     */
    @GetMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<BookingResponseDTO>> getBookingById(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable String id) {

        log.info("API: GET /api/v1/bookings/{} requested by user {}", id, principal.getId());
        BookingResponseDTO booking = bookingService.getBookingById(principal, id);
        return ResponseEntity.ok(ApiResponse.success("Booking retrieved", booking));
    }

    /**
     * Reschedule booking to another time slot.
     */
    @PutMapping("/{id}/reschedule")
    @PreAuthorize("hasAnyRole('DRIVER', 'ADMIN')")
    public ResponseEntity<ApiResponse<BookingResponseDTO>> rescheduleBooking(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable String id,
            @Valid @RequestBody RescheduleBookingRequestDTO request) {

        log.info("API: PUT /api/v1/bookings/{}/reschedule requested by user {}", id, principal.getId());
        BookingResponseDTO booking = bookingService.rescheduleBooking(principal, id, request);
        return ResponseEntity.ok(ApiResponse.success("Booking rescheduled successfully", booking));
    }

    /**
     * Cancel booking.
     */
    @PostMapping("/{id}/cancel")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<BookingResponseDTO>> cancelBooking(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable String id,
            @RequestBody(required = false) Map<String, String> body) {

        String reason = body != null ? body.getOrDefault("reason", "Cancelled by user") : "Cancelled by user";
        log.info("API: POST /api/v1/bookings/{}/cancel requested by user {}", id, principal.getId());
        BookingResponseDTO booking = bookingService.cancelBooking(principal, id, reason);
        return ResponseEntity.ok(ApiResponse.success("Booking cancelled successfully", booking));
    }

    /**
     * Verify 6-digit handshake OTP at host wallbox or host portal.
     * Unlocks the charging relay and transitions status to IN_PROGRESS.
     */
    @PostMapping("/verify-otp")
    @PreAuthorize("hasAnyRole('HOST', 'ADMIN')")
    public ResponseEntity<ApiResponse<VerifyOtpResponseDTO>> verifyCheckinOtp(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody VerifyOtpRequestDTO request) {

        log.info("API: POST /api/v1/bookings/verify-otp requested by host {}", principal.getId());
        VerifyOtpResponseDTO response = bookingService.verifyCheckinOtp(principal, request);
        return ResponseEntity.ok(ApiResponse.success(response.getMessage(), response));
    }
}

