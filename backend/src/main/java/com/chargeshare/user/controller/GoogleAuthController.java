package com.chargeshare.user.controller;

import com.chargeshare.user.dto.ApiResponse;
import com.chargeshare.user.dto.AuthResponse;
import com.chargeshare.user.dto.GoogleAuthRequest;
import com.chargeshare.user.service.GoogleAuthService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@Slf4j
@RestController
@RequestMapping("/api/v1/auth/google")
@RequiredArgsConstructor
public class GoogleAuthController {

    private final GoogleAuthService googleAuthService;

    @PostMapping("/callback")
    public ResponseEntity<ApiResponse<AuthResponse>> googleCallback(@RequestBody GoogleAuthRequest request) {
        log.info("Received Google OAuth authentication request");
        AuthResponse response = googleAuthService.authenticate(request);
        return ResponseEntity.ok(ApiResponse.ok(response, "Google authentication successful"));
    }

    @GetMapping("/config")
    public ResponseEntity<ApiResponse<Map<String, String>>> getGoogleConfig() {
        return ResponseEntity.ok(ApiResponse.ok(googleAuthService.getPublicConfig()));
    }
}

