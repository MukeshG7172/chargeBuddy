package com.chargeshare.admin.controller;

import com.chargeshare.admin.entity.PlatformSettings;
import com.chargeshare.admin.repository.AdminQueryRepository;
import com.chargeshare.admin.service.AdminService;
import com.chargeshare.security.UserPrincipal;
import com.chargeshare.user.dto.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/admin")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AdminController {

    private final AdminService adminService;

    private ResponseEntity<ApiResponse<List<Map<String, Object>>>> toPagedResponse(AdminQueryRepository.PagedResult result) {
        return ResponseEntity.ok(ApiResponse.paginated(result.rows(), result.pagination(), result.meta()));
    }

    @GetMapping("/overview")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getOverview(
            @RequestParam(defaultValue = "7_DAYS") String period) {
        return ResponseEntity.ok(ApiResponse.ok(adminService.getOverview(period)));
    }

    @GetMapping("/verifications")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> getVerifications(
            @RequestParam(defaultValue = "ALL") String status,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int limit) {
        return toPagedResponse(adminService.getVerificationsPaged(status, search, page, limit));
    }

    @GetMapping("/verifications/{id}")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getVerificationDetail(@PathVariable String id) {
        return ResponseEntity.ok(ApiResponse.ok(adminService.getVerificationDetail(id)));
    }

    @PostMapping("/verifications/{id}/decision")
    public ResponseEntity<ApiResponse<Map<String, Object>>> decideVerification(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable String id,
            @RequestBody Map<String, String> body) {
        return ResponseEntity.ok(ApiResponse.ok(adminService.decideVerification(principal, id, body), "Verification status updated"));
    }

    @PostMapping("/verifications/{id}/reveal")
    public ResponseEntity<ApiResponse<Map<String, Object>>> revealSensitiveId(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable String id) {
        return ResponseEntity.ok(ApiResponse.ok(adminService.logSensitiveReveal(principal, id)));
    }

    @GetMapping("/users")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> getUsers(
            @RequestParam(defaultValue = "ALL") String role,
            @RequestParam(defaultValue = "ALL") String status,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int limit) {
        return toPagedResponse(adminService.getUsersPaged(role, status, search, page, limit));
    }

    @GetMapping("/users/{id}")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getUserDetail(@PathVariable String id) {
        return ResponseEntity.ok(ApiResponse.ok(adminService.getUserDetail(id)));
    }

    @PatchMapping("/users/{id}/status")
    public ResponseEntity<ApiResponse<Map<String, Object>>> updateUserModeration(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable String id,
            @RequestBody Map<String, Object> body) {
        return ResponseEntity.ok(ApiResponse.ok(adminService.updateUserModeration(principal, id, body), "User moderation state updated"));
    }

    @GetMapping("/chargers")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> getChargers(
            @RequestParam(defaultValue = "ALL") String status,
            @RequestParam(defaultValue = "ALL") String connector,
            @RequestParam(defaultValue = "ALL") String power,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int limit) {
        return toPagedResponse(adminService.getChargersPaged(status, connector, power, search, page, limit));
    }

    @GetMapping("/chargers/{id}")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getChargerDetail(@PathVariable String id) {
        return ResponseEntity.ok(ApiResponse.ok(adminService.getChargerDetail(id)));
    }

    @PatchMapping("/chargers/{id}/status")
    public ResponseEntity<ApiResponse<Map<String, Object>>> updateChargerStatus(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable String id,
            @RequestBody Map<String, String> body) {
        return ResponseEntity.ok(ApiResponse.ok(adminService.updateChargerStatus(principal, id, body), "Charger status updated"));
    }

    @GetMapping("/bookings")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> getBookings(
            @RequestParam(defaultValue = "ALL") String status,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int limit) {
        return toPagedResponse(adminService.getBookingsPaged(status, search, page, limit));
    }

    @GetMapping("/bookings/{id}")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getBookingDetail(@PathVariable String id) {
        return ResponseEntity.ok(ApiResponse.ok(adminService.getBookingDetail(id)));
    }

    @PostMapping("/bookings/{id}/cancel")
    public ResponseEntity<ApiResponse<Map<String, Object>>> forceCancelBooking(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable String id,
            @RequestBody Map<String, String> body) {
        return ResponseEntity.ok(ApiResponse.ok(adminService.forceCancelBooking(principal, id, body), "Booking cancelled"));
    }

    @GetMapping("/disputes")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> getDisputes(
            @RequestParam(defaultValue = "ALL") String category,
            @RequestParam(defaultValue = "ALL") String status,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int limit) {
        return toPagedResponse(adminService.getDisputesPaged(category, status, search, page, limit));
    }

    @PostMapping("/disputes")
    public ResponseEntity<ApiResponse<Map<String, Object>>> createDispute(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody Map<String, Object> body) {
        return ResponseEntity.ok(ApiResponse.ok(adminService.createDispute(principal, body), "Dispute logged"));
    }

    @GetMapping("/disputes/{id}")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getDisputeDetail(@PathVariable String id) {
        return ResponseEntity.ok(ApiResponse.ok(adminService.getDisputeDetail(id)));
    }

    @PostMapping("/disputes/{id}/resolve")
    public ResponseEntity<ApiResponse<Map<String, Object>>> resolveDispute(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable String id,
            @RequestBody Map<String, Object> body) {
        return ResponseEntity.ok(ApiResponse.ok(adminService.resolveDispute(principal, id, body), "Dispute updated"));
    }

    @GetMapping("/payments")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> getPayments(
            @RequestParam(defaultValue = "transactions") String tab,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int limit) {
        return toPagedResponse(adminService.getPaymentsPaged(tab, page, limit));
    }

    @PostMapping("/payments/refund")
    public ResponseEntity<ApiResponse<Map<String, Object>>> issueRefund(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody Map<String, Object> body) {
        return ResponseEntity.ok(ApiResponse.ok(adminService.issueRefund(principal, body), "Refund processed"));
    }

    @GetMapping("/analytics")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> getAnalytics(
            @RequestParam(defaultValue = "30d") String range,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int limit) {
        return toPagedResponse(adminService.getAnalyticsPaged(range, page, limit));
    }

    @GetMapping("/settings")
    public ResponseEntity<ApiResponse<PlatformSettings>> getSettings() {
        return ResponseEntity.ok(ApiResponse.ok(adminService.getSettings()));
    }

    @PutMapping("/settings")
    public ResponseEntity<ApiResponse<Map<String, Object>>> updateSettings(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody PlatformSettings incoming) {
        return ResponseEntity.ok(ApiResponse.ok(adminService.updateSettings(principal, incoming), "Settings saved"));
    }

    @GetMapping("/audit-logs")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> getAuditLogs(
            @RequestParam(defaultValue = "ALL") String action,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int limit) {
        return toPagedResponse(adminService.getAuditLogsPaged(action, search, page, limit));
    }
}
