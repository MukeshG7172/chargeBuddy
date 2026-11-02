package com.chargeshare.user.controller;

import com.chargeshare.exception.ApiException;
import com.chargeshare.security.UserPrincipal;
import com.chargeshare.user.dto.ApiResponse;
import com.chargeshare.user.dto.SendOtpRequestDTO;
import com.chargeshare.user.dto.VerificationStatusResponseDTO;
import com.chargeshare.user.dto.VerifyOtpRequestDTO;
import com.chargeshare.user.service.VerificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@Slf4j
@RestController
@RequestMapping("/api/v1/verification")
@RequiredArgsConstructor
public class VerificationController {

    private final VerificationService verificationService;

    @PostMapping("/send-email-otp")
    public ResponseEntity<ApiResponse<VerificationStatusResponseDTO>> sendEmailOtp(
            @RequestBody(required = false) SendOtpRequestDTO request,
            @AuthenticationPrincipal UserPrincipal principal) {
        String email = request != null ? request.getEmail() : null;
        String userId = principal != null ? principal.getId() : null;
        VerificationStatusResponseDTO res = verificationService.sendEmailOtp(email, userId);
        return ResponseEntity.ok(ApiResponse.ok(res, "Email OTP dispatched successfully"));
    }

    @PostMapping("/send-phone-otp")
    public ResponseEntity<ApiResponse<VerificationStatusResponseDTO>> sendPhoneOtp(
            @RequestBody(required = false) SendOtpRequestDTO request,
            @AuthenticationPrincipal UserPrincipal principal) {
        String phone = request != null ? request.getPhoneNumber() : null;
        String userId = principal != null ? principal.getId() : null;
        VerificationStatusResponseDTO res = verificationService.sendPhoneOtp(phone, userId);
        return ResponseEntity.ok(ApiResponse.ok(res, "SMS OTP dispatched successfully"));
    }

    @PostMapping("/verify-email")
    public ResponseEntity<ApiResponse<VerificationStatusResponseDTO>> verifyEmail(
            @RequestBody VerifyOtpRequestDTO request,
            @AuthenticationPrincipal UserPrincipal principal) {
        String email = request != null ? request.getEmail() : null;
        String otp = request != null ? request.getEmailOtp() : null;
        String userId = principal != null ? principal.getId() : null;
        VerificationStatusResponseDTO res = verificationService.verifyEmail(email, otp, userId);
        return ResponseEntity.ok(ApiResponse.ok(res, "Email verified successfully"));
    }

    @PostMapping("/verify-phone")
    public ResponseEntity<ApiResponse<VerificationStatusResponseDTO>> verifyPhone(
            @RequestBody VerifyOtpRequestDTO request,
            @AuthenticationPrincipal UserPrincipal principal) {
        String phone = request != null ? request.getPhoneNumber() : null;
        String otp = request != null ? request.getPhoneOtp() : null;
        String userId = principal != null ? principal.getId() : null;
        VerificationStatusResponseDTO res = verificationService.verifyPhone(phone, otp, userId);
        return ResponseEntity.ok(ApiResponse.ok(res, "Phone number verified successfully"));
    }

    @PostMapping("/verify-both")
    public ResponseEntity<ApiResponse<VerificationStatusResponseDTO>> verifyBoth(
            @RequestBody VerifyOtpRequestDTO request,
            @AuthenticationPrincipal UserPrincipal principal) {
        String userId = principal != null ? principal.getId() : null;
        VerificationStatusResponseDTO res = verificationService.verifyBoth(request, userId);
        return ResponseEntity.ok(ApiResponse.ok(res, "Account verification completed"));
    }

    @GetMapping("/status")
    public ResponseEntity<ApiResponse<VerificationStatusResponseDTO>> getStatus(
            @AuthenticationPrincipal UserPrincipal principal) {
        if (principal == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Authentication required to query verification status.");
        }
        VerificationStatusResponseDTO res = verificationService.getVerificationStatus(principal.getId());
        return ResponseEntity.ok(ApiResponse.ok(res, "Verification status retrieved"));
    }
}

