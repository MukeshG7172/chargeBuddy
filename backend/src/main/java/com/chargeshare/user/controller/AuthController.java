package com.chargeshare.user.controller;

import com.chargeshare.security.UserPrincipal;
import com.chargeshare.user.dto.ApiResponse;
import com.chargeshare.user.dto.AuthResponse;
import com.chargeshare.user.dto.LoginRequest;
import com.chargeshare.user.dto.RegisterRequest;
import com.chargeshare.user.dto.UserProfileDto;
import com.chargeshare.user.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/auth/login")
    public ResponseEntity<ApiResponse<AuthResponse>> login(@Valid @RequestBody LoginRequest request) {
        AuthResponse response = authService.login(request);
        return ResponseEntity.ok(ApiResponse.ok(response, "Login successful"));
    }

    @PostMapping("/auth/register")
    public ResponseEntity<ApiResponse<AuthResponse>> register(@Valid @RequestBody RegisterRequest request) {
        AuthResponse response = authService.register(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(response, "User registered successfully"));
    }

    @PostMapping("/auth/logout")
    public ResponseEntity<ApiResponse<Void>> logout(
            @RequestHeader(value = "Authorization", required = false) String bearerToken) {
        authService.logout(bearerToken);
        return ResponseEntity.ok(ApiResponse.ok(null, "Logged out successfully"));
    }

    @GetMapping("/auth/me")
    public ResponseEntity<ApiResponse<UserProfileDto>> getCurrentUser(
            @AuthenticationPrincipal UserPrincipal principal) {
        UserProfileDto profile = authService.getCurrentUserProfile(principal.getId());
        return ResponseEntity.ok(ApiResponse.ok(profile));
    }

    // Role-Based Access Control (RBAC) verification endpoints
    @GetMapping("/admin/test")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Map<String, String>>> testAdminAccess(
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.ok(Map.of(
                "message", "Admin authorized access verified",
                "userId", principal.getId(),
                "role", "ADMIN"
        )));
    }

    @GetMapping("/driver/test")
    @PreAuthorize("hasAnyRole('DRIVER', 'ADMIN')")
    public ResponseEntity<ApiResponse<Map<String, String>>> testDriverAccess(
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.ok(Map.of(
                "message", "Driver authorized access verified",
                "userId", principal.getId()
        )));
    }

    @GetMapping("/host/test")
    @PreAuthorize("hasAnyRole('HOST', 'ADMIN')")
    public ResponseEntity<ApiResponse<Map<String, String>>> testHostAccess(
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.ok(Map.of(
                "message", "Host authorized access verified",
                "userId", principal.getId()
        )));
    }

    @GetMapping("/fleet/test")
    @PreAuthorize("hasAnyRole('FLEET_DISPATCHER', 'ADMIN')")
    public ResponseEntity<ApiResponse<Map<String, String>>> testFleetAccess(
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.ok(Map.of(
                "message", "Fleet dispatcher authorized access verified",
                "userId", principal.getId()
        )));
    }
}

