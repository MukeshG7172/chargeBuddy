package com.chargeshare.payment.controller;

import com.chargeshare.payment.dto.*;
import com.chargeshare.payment.service.PaymentService;
import com.chargeshare.security.UserPrincipal;
import com.chargeshare.user.dto.ApiResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@Slf4j
@RestController
@RequestMapping("/api/v1/payments")
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentService paymentService;

    /**
     * Initiate payment order for a charging session.
     * Generates a standard NPCI UPI payload & Razorpay order reference.
     */
    @PostMapping("/initiate")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<PaymentOrderResponseDTO>> initiatePayment(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody InitiatePaymentRequestDTO request) {

        log.info("API: POST /api/v1/payments/initiate requested by user {}", principal.getId());
        PaymentOrderResponseDTO order = paymentService.initiatePayment(principal, request);
        return ResponseEntity.ok(ApiResponse.success("Payment order generated successfully", order));
    }

    /**
     * Verify and capture payment (Razorpay callback, webhook, or simulated driver settlement).
     * Credits host wallet balance automatically.
     */
    @PostMapping("/verify")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<PaymentReceiptDTO>> verifyPayment(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody VerifyPaymentRequestDTO request) {

        log.info("API: POST /api/v1/payments/verify requested by user {}", principal.getId());
        PaymentReceiptDTO receipt = paymentService.verifyPayment(principal, request);
        return ResponseEntity.ok(ApiResponse.success("Payment captured successfully. Host wallet credited.", receipt));
    }

    /**
     * Get payment tax receipt by session ID or booking ID.
     */
    @GetMapping("/session/{sessionId}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<PaymentReceiptDTO>> getReceiptBySession(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable String sessionId) {

        log.info("API: GET /api/v1/payments/session/{} requested by user {}", sessionId, principal.getId());
        PaymentReceiptDTO receipt = paymentService.getReceipt(principal, sessionId);
        return ResponseEntity.ok(ApiResponse.success("Payment receipt retrieved", receipt));
    }

    /**
     * Get payment receipt by payment ID.
     */
    @GetMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<PaymentReceiptDTO>> getReceiptById(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable String id) {

        log.info("API: GET /api/v1/payments/{} requested by user {}", id, principal.getId());
        PaymentReceiptDTO receipt = paymentService.getReceipt(principal, id);
        return ResponseEntity.ok(ApiResponse.success("Payment receipt retrieved", receipt));
    }

    /**
     * Get host wallet balance, lifetime earnings, and settlement ledger.
     */
    @GetMapping("/wallet")
    @PreAuthorize("hasAnyRole('HOST', 'ADMIN')")
    public ResponseEntity<ApiResponse<HostWalletSummaryDTO>> getHostWallet(
            @AuthenticationPrincipal UserPrincipal principal) {

        log.info("API: GET /api/v1/payments/wallet requested by host {}", principal.getId());
        HostWalletSummaryDTO wallet = paymentService.getHostWallet(principal);
        return ResponseEntity.ok(ApiResponse.success("Host wallet balance and ledger retrieved", wallet));
    }
}

