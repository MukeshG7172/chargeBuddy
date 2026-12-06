package com.chargeshare.admin.controller;

import com.chargeshare.admin.service.AdminService;
import com.chargeshare.security.UserPrincipal;
import com.chargeshare.user.dto.ApiResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@Slf4j
@RestController
@RequestMapping("/api/v1/disputes")
@RequiredArgsConstructor
@PreAuthorize("isAuthenticated()")
public class DisputeController {

    private final AdminService adminService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> getMyDisputes(
            @AuthenticationPrincipal UserPrincipal principal) {
        log.info("API: GET /api/v1/disputes requested by user {}", principal.getId());
        return ResponseEntity.ok(ApiResponse.ok(adminService.getMyDisputes(principal), "Disputes retrieved"));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<Map<String, Object>>> createDispute(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody Map<String, Object> body) {
        log.info("API: POST /api/v1/disputes requested by user {}", principal.getId());
        return ResponseEntity.ok(ApiResponse.ok(adminService.createUserDispute(principal, body), "Dispute submitted"));
    }
}
