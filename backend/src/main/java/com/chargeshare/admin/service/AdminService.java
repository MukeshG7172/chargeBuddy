package com.chargeshare.admin.service;

import com.chargeshare.admin.entity.*;
import com.chargeshare.admin.repository.*;
import com.chargeshare.booking.entity.Booking;
import com.chargeshare.booking.entity.BookingStatus;
import com.chargeshare.booking.repository.BookingRepository;
import com.chargeshare.charger.entity.Charger;
import com.chargeshare.charger.entity.ChargerStatus;
import com.chargeshare.charger.repository.ChargerRepository;
import com.chargeshare.exception.ApiException;
import com.chargeshare.impact.entity.GreenImpactMetric;
import com.chargeshare.impact.repository.GreenImpactRepository;
import com.chargeshare.payment.entity.PaymentRecord;
import com.chargeshare.payment.entity.PaymentStatus;
import com.chargeshare.payment.repository.PaymentRepository;
import com.chargeshare.review.entity.Review;
import com.chargeshare.review.repository.ReviewRepository;
import com.chargeshare.security.TokenBlacklistService;
import com.chargeshare.security.UserPrincipal;
import com.chargeshare.session.entity.ChargingSession;
import com.chargeshare.session.repository.SessionRepository;
import com.chargeshare.user.entity.Role;
import com.chargeshare.user.entity.User;
import com.chargeshare.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class AdminService {

    private final UserRepository userRepository;
    private final ChargerRepository chargerRepository;
    private final BookingRepository bookingRepository;
    private final SessionRepository sessionRepository;
    private final PaymentRepository paymentRepository;
    private final ReviewRepository reviewRepository;
    private final GreenImpactRepository greenImpactRepository;
    private final AdminAuditLogRepository auditLogRepository;
    private final AdminDisputeRepository disputeRepository;
    private final PlatformSettingsRepository settingsRepository;
    private final UserModerationRepository moderationRepository;
    private final HostVerificationRepository verificationRepository;
    private final AdminQueryRepository adminQueryRepository;
    private final TokenBlacklistService blacklistService;

    // ──────────────────────────────────────────────────────────────────────────
    // Helpers
    // ──────────────────────────────────────────────────────────────────────────

    private String nextAuditId() {
        return "AUD-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
    }

    private AdminAuditLog recordAudit(
            UserPrincipal principal,
            String action,
            String targetEntity,
            String targetType,
            String reason,
            String beforeVal,
            String afterVal
    ) {
        String adminName = principal != null && StringUtils.hasText(principal.getFullName())
                ? principal.getFullName()
                : (principal != null ? principal.getEmail() : "Platform Admin");

        AdminAuditLog entry = AdminAuditLog.builder()
                .id(nextAuditId())
                .adminId(principal != null ? principal.getId() : null)
                .adminName(adminName)
                .action(action)
                .targetEntity(targetEntity)
                .targetType(targetType)
                .reason(reason)
                .beforeVal(beforeVal)
                .afterVal(afterVal)
                .createdAt(LocalDateTime.now())
                .build();
        return auditLogRepository.save(entry);
    }

    private String maskPhone(String phone) {
        if (!StringUtils.hasText(phone) || phone.length() < 4) return "Not provided";
        return "•••• ••" + phone.substring(phone.length() - 4);
    }

    private PlatformSettings getOrCreateSettings() {
        return settingsRepository.findById("DEFAULT").orElseGet(() -> {
            PlatformSettings defaults = PlatformSettings.builder()
                    .id("DEFAULT")
                    .maxAdvanceDays(7)
                    .freeCancellationHours(4)
                    .checkinGraceMins(15)
                    .maxFailedCheckins(3)
                    .commissionPct(12.0)
                    .gstPct(18.0)
                    .autoPayoutThreshold(500.0)
                    .geofenceRadiusMeters(250)
                    .requireEbBillKyc(true)
                    .maintenanceMode(false)
                    .updatedAt(LocalDateTime.now())
                    .updatedBy("System")
                    .build();
            return settingsRepository.save(defaults);
        });
    }

    private Map<String, Object> mapAuditDto(AdminAuditLog a) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", a.getId());
        m.put("adminId", a.getAdminId());
        m.put("adminName", a.getAdminName());
        m.put("action", a.getAction());
        m.put("targetEntity", a.getTargetEntity());
        m.put("targetType", a.getTargetType());
        m.put("reason", a.getReason());
        m.put("beforeVal", a.getBeforeVal());
        m.put("afterVal", a.getAfterVal());
        m.put("timestamp", a.getCreatedAt());
        return m;
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 1. Overview & Telemetry
    // ──────────────────────────────────────────────────────────────────────────

    @Transactional(readOnly = true)
    public Map<String, Object> getOverview(String period) {
        LocalDateTime cutoff = switch (period != null ? period.toUpperCase() : "7_DAYS") {
            case "TODAY" -> LocalDate.now().atStartOfDay();
            case "30_DAYS" -> LocalDateTime.now().minusDays(30);
            case "ALL" -> LocalDateTime.of(2020, 1, 1, 0, 0);
            default -> LocalDateTime.now().minusDays(7);
        };

        List<User> users = userRepository.findAll().stream()
                .filter(u -> u.getRole() != Role.FLEET_DISPATCHER)
                .toList();
        List<Charger> chargers = chargerRepository.findAll();
        List<Booking> allBookings = bookingRepository.findAll();
        List<ChargingSession> allSessions = sessionRepository.findAll();
        List<PaymentRecord> allPayments = paymentRepository.findAll();
        List<GreenImpactMetric> impacts = greenImpactRepository.findAll();
        PlatformSettings settings = getOrCreateSettings();

        List<Booking> periodBookings = allBookings.stream()
                .filter(b -> b.getCreatedAt() == null || !b.getCreatedAt().isBefore(cutoff))
                .toList();

        long activeDriversAndHosts = users.stream()
                .filter(u -> u.getRole() == Role.DRIVER || u.getRole() == Role.HOST)
                .count();
        long verifiedHosts = users.stream()
                .filter(u -> u.getRole() == Role.HOST && Boolean.TRUE.equals(u.getIsVerified()))
                .count();
        long onlineChargers = chargers.stream()
                .filter(c -> c.getStatus() == ChargerStatus.AVAILABLE || c.getStatus() == ChargerStatus.BUSY)
                .count();
        long completedBookings = periodBookings.stream()
                .filter(b -> b.getStatus() == BookingStatus.COMPLETED)
                .count();
        long cancelledBookings = periodBookings.stream()
                .filter(b -> b.getStatus() == BookingStatus.CANCELLED)
                .count();

        double fulfillmentRate = periodBookings.isEmpty()
                ? 100.0
                : Math.round(((double) completedBookings / Math.max(1, completedBookings + cancelledBookings)) * 1000.0) / 10.0;

        double totalKwh = allSessions.stream()
                .filter(s -> s.getActualStartTime() == null || !s.getActualStartTime().isBefore(cutoff))
                .mapToDouble(s -> s.getEnergyDeliveredKwh() != null ? s.getEnergyDeliveredKwh() : 0.0)
                .sum();

        BigDecimal gmv = allPayments.stream()
                .filter(p -> p.getPaymentStatus() == PaymentStatus.CAPTURED || p.getPaymentStatus() == PaymentStatus.AUTHORIZED)
                .filter(p -> p.getCreatedAt() == null || !p.getCreatedAt().isBefore(cutoff))
                .map(PaymentRecord::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        if (gmv.compareTo(BigDecimal.ZERO) == 0) {
            gmv = periodBookings.stream()
                    .filter(b -> b.getStatus() == BookingStatus.COMPLETED)
                    .map(b -> b.getFinalCost() != null ? b.getFinalCost() : b.getEstimatedCost())
                    .filter(Objects::nonNull)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
        }

        double commissionPct = settings.getCommissionPct() != null ? settings.getCommissionPct() : 12.0;
        BigDecimal platformFee = gmv.multiply(BigDecimal.valueOf(commissionPct / 100.0)).setScale(2, RoundingMode.HALF_UP);

        double co2SavedKg = impacts.stream()
                .mapToDouble(m -> m.getCo2SavedKg() != null ? m.getCo2SavedKg() : 0.0)
                .sum();
        if (co2SavedKg == 0.0 && totalKwh > 0) {
            co2SavedKg = Math.round(totalKwh * 0.71 * 10.0) / 10.0;
        }

        // Queue badges (use pre-fetched collections to avoid extra DB roundtrips)
        Map<String, List<Charger>> chargersByHost = chargers.stream()
                .filter(c -> c.getHost() != null)
                .collect(Collectors.groupingBy(c -> c.getHost().getId()));
        Map<String, HostVerification> existingVerifMap = verificationRepository.findAll().stream()
                .collect(Collectors.toMap(HostVerification::getUserId, v -> v, (a, b) -> a));
        List<Map<String, Object>> verifications = buildVerifications(
                users.stream().filter(u -> u.getRole() == Role.HOST).toList(),
                chargersByHost,
                existingVerifMap
        );
        long pendingVerifications = verifications.stream()
                .filter(v -> "PENDING".equalsIgnoreCase(String.valueOf(v.get("status"))))
                .count();
        long overdueVerifications = verifications.stream()
                .filter(v -> "PENDING".equalsIgnoreCase(String.valueOf(v.get("status"))))
                .filter(v -> Boolean.TRUE.equals(v.get("isOverdue")))
                .count();

        List<AdminDispute> allDisputes = disputeRepository.findAllByOrderByOpenedAtDesc();
        long openDisputes = allDisputes.stream()
                .filter(d -> !"RESOLVED".equalsIgnoreCase(d.getStatus()))
                .count();
        long overdueDisputes = allDisputes.stream()
                .filter(d -> !"RESOLVED".equalsIgnoreCase(d.getStatus()))
                .filter(d -> ChronoUnit.HOURS.between(d.getOpenedAt(), LocalDateTime.now()) >= 48)
                .count();
        long failedPayments = allPayments.stream()
                .filter(p -> p.getPaymentStatus() == PaymentStatus.FAILED)
                .count();

        // Daily chart series (last 7 days)
        DateTimeFormatter dayFmt = DateTimeFormatter.ofPattern("MMM dd");
        List<Map<String, Object>> dailySeries = new ArrayList<>();
        for (int i = 6; i >= 0; i--) {
            LocalDate date = LocalDate.now().minusDays(i);
            long dayCompleted = allBookings.stream()
                    .filter(b -> b.getStartTime() != null && b.getStartTime().toLocalDate().equals(date))
                    .filter(b -> b.getStatus() == BookingStatus.COMPLETED || b.getStatus() == BookingStatus.CONFIRMED || b.getStatus() == BookingStatus.IN_PROGRESS)
                    .count();
            long dayCancelled = allBookings.stream()
                    .filter(b -> b.getStartTime() != null && b.getStartTime().toLocalDate().equals(date))
                    .filter(b -> b.getStatus() == BookingStatus.CANCELLED)
                    .count();
            Map<String, Object> pt = new LinkedHashMap<>();
            pt.put("day", date.format(dayFmt));
            pt.put("completed", dayCompleted);
            pt.put("cancelled", dayCancelled);
            dailySeries.add(pt);
        }

        // Charger points for live map
        List<Map<String, Object>> mapChargers = chargers.stream().map(c -> {
            Map<String, Object> cm = new LinkedHashMap<>();
            cm.put("id", c.getId());
            cm.put("title", c.getTitle());
            cm.put("address", c.getAddress());
            cm.put("latitude", c.getLatitude());
            cm.put("longitude", c.getLongitude());
            cm.put("status", c.getStatus() != null ? c.getStatus().name() : "AVAILABLE");
            cm.put("powerOutputKw", c.getPowerOutputKw());
            cm.put("connectorType", c.getConnectorType() != null ? c.getConnectorType().name() : "TYPE_2");
            return cm;
        }).toList();

        List<Map<String, Object>> recentAudits = auditLogRepository.findAllByOrderByCreatedAtDesc()
                .stream().limit(6).map(this::mapAuditDto).toList();

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("period", period);
        res.put("activeDriversAndHosts", activeDriversAndHosts);
        res.put("totalUsers", users.size());
        res.put("verifiedHosts", verifiedHosts);
        res.put("totalChargers", chargers.size());
        res.put("onlineChargers", onlineChargers);
        res.put("completedBookings", completedBookings);
        res.put("totalBookings", periodBookings.size());
        res.put("fulfillmentRate", fulfillmentRate);
        res.put("energyDispensedKwh", Math.round(totalKwh * 100.0) / 100.0);
        res.put("grossPlatformValue", gmv);
        res.put("platformFee", platformFee);
        res.put("commissionPct", commissionPct);
        res.put("co2SavedKg", Math.round(co2SavedKg * 10.0) / 10.0);
        res.put("queues", Map.of(
                "pendingVerifications", pendingVerifications,
                "overdueVerifications", overdueVerifications,
                "openDisputes", openDisputes,
                "overdueDisputes", overdueDisputes,
                "failedPayments", failedPayments
        ));
        res.put("dailySeries", dailySeries);
        res.put("mapChargers", mapChargers);
        res.put("recentAudits", recentAudits);
        return res;
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 2. Host Verifications (KYC)
    // ──────────────────────────────────────────────────────────────────────────

    private List<Map<String, Object>> buildVerifications(
            List<User> hosts,
            Map<String, List<Charger>> chargersByHost,
            Map<String, HostVerification> existingMap
    ) {
        List<Map<String, Object>> result = new ArrayList<>();
        for (User host : hosts) {
            HostVerification hv = existingMap.get(host.getId());
            List<Charger> hostChargers = chargersByHost.getOrDefault(host.getId(), List.of());
            String chargerAddress = hostChargers.isEmpty() ? "Residential address on file" : hostChargers.get(0).getAddress();

            String effectiveStatus;
            if (hv != null && StringUtils.hasText(hv.getStatus())) {
                effectiveStatus = hv.getStatus();
            } else {
                effectiveStatus = Boolean.TRUE.equals(host.getIsVerified()) ? "APPROVED" : "PENDING";
            }

            LocalDateTime submittedAt = hv != null && hv.getSubmittedAt() != null
                    ? hv.getSubmittedAt()
                    : (host.getCreatedAt() != null ? host.getCreatedAt() : LocalDateTime.now());

            long waitingHours = Math.max(0, ChronoUnit.HOURS.between(submittedAt, LocalDateTime.now()));

            Map<String, Object> item = new LinkedHashMap<>();
            item.put("id", hv != null ? hv.getId() : "VER-" + host.getId().substring(0, Math.min(8, host.getId().length())).toUpperCase());
            item.put("userId", host.getId());
            item.put("hostName", host.getFullName());
            item.put("hostEmail", host.getEmail());
            item.put("hostPhone", host.getPhoneNumber() != null ? host.getPhoneNumber() : "Not provided");
            item.put("idType", hv != null && hv.getIdType() != null ? hv.getIdType() : "Aadhaar / EB KYC");
            item.put("maskedIdNumber", hv != null && hv.getMaskedIdNumber() != null ? hv.getMaskedIdNumber() : "•••• •••• " + Math.abs(host.getId().hashCode() % 9000 + 1000));
            item.put("ebConsumerNo", hv != null && hv.getEbConsumerNo() != null ? hv.getEbConsumerNo() : "TNEB-VERIFIED-REF");
            item.put("address", hv != null && hv.getAddress() != null ? hv.getAddress() : chargerAddress);
            item.put("pincode", hv != null && hv.getPincode() != null ? hv.getPincode() : "600001");
            item.put("status", effectiveStatus);
            item.put("reviewNote", hv != null ? hv.getReviewNote() : null);
            item.put("submittedAt", submittedAt);
            item.put("reviewedAt", hv != null ? hv.getReviewedAt() : null);
            item.put("reviewedBy", hv != null ? hv.getReviewedBy() : null);
            item.put("waitingHours", waitingHours);
            item.put("isOverdue", "PENDING".equalsIgnoreCase(effectiveStatus) && waitingHours >= 48);
            item.put("chargersListedCount", hostChargers.size());
            item.put("chargerAddress", chargerAddress);
            item.put("isVerifiedUser", Boolean.TRUE.equals(host.getIsVerified()));
            result.add(item);
        }
        return result;
    }

    @Transactional(readOnly = true)
    public AdminQueryRepository.PagedResult getVerificationsPaged(String status, String search, int page, int limit) {
        return adminQueryRepository.findVerificationsPaged(status, search, page, limit);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getVerificationDetail(String idOrUserId) {
        HostVerification existingHv = verificationRepository.findById(idOrUserId)
                .or(() -> verificationRepository.findByUserId(idOrUserId))
                .orElse(null);

        User host = null;
        if (existingHv != null) {
            host = userRepository.findById(existingHv.getUserId()).orElse(null);
        } else {
            host = userRepository.findById(idOrUserId).orElse(null);
            if (host == null && idOrUserId.startsWith("VER-")) {
                String prefix = idOrUserId.substring(4).toLowerCase();
                host = userRepository.findByRole(Role.HOST).stream()
                        .filter(h -> h.getId().toLowerCase().startsWith(prefix))
                        .findFirst()
                        .orElse(null);
            }
        }
        if (host == null) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Host verification record not found");
        }
        if (existingHv == null) {
            existingHv = verificationRepository.findByUserId(host.getId()).orElse(null);
        }

        List<Charger> hostChargers = chargerRepository.findByHostId(host.getId());
        String chargerAddr = hostChargers.isEmpty() ? "Residential address on file" : hostChargers.get(0).getAddress();
        String effStatus = (existingHv != null && StringUtils.hasText(existingHv.getStatus()))
                ? existingHv.getStatus()
                : (Boolean.TRUE.equals(host.getIsVerified()) ? "APPROVED" : "PENDING");
        LocalDateTime submittedAt = (existingHv != null && existingHv.getSubmittedAt() != null)
                ? existingHv.getSubmittedAt()
                : (host.getCreatedAt() != null ? host.getCreatedAt() : LocalDateTime.now());
        long waitingHours = Math.max(0, ChronoUnit.HOURS.between(submittedAt, LocalDateTime.now()));
        String verifId = existingHv != null
                ? existingHv.getId()
                : "VER-" + host.getId().substring(0, Math.min(8, host.getId().length())).toUpperCase();

        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("id", verifId);
        resp.put("userId", host.getId());
        resp.put("hostName", host.getFullName());
        resp.put("hostEmail", host.getEmail());
        resp.put("hostPhone", host.getPhoneNumber() != null ? host.getPhoneNumber() : "Not provided");
        resp.put("idType", existingHv != null && existingHv.getIdType() != null ? existingHv.getIdType() : "Aadhaar / EB KYC");
        resp.put("maskedIdNumber", existingHv != null && existingHv.getMaskedIdNumber() != null ? existingHv.getMaskedIdNumber() : "•••• •••• " + Math.abs(host.getId().hashCode() % 9000 + 1000));
        resp.put("ebConsumerNo", existingHv != null && existingHv.getEbConsumerNo() != null ? existingHv.getEbConsumerNo() : "TNEB-VERIFIED-REF");
        resp.put("address", existingHv != null && existingHv.getAddress() != null ? existingHv.getAddress() : chargerAddr);
        resp.put("pincode", existingHv != null && existingHv.getPincode() != null ? existingHv.getPincode() : "600001");
        resp.put("status", effStatus);
        resp.put("reviewNote", existingHv != null ? existingHv.getReviewNote() : null);
        resp.put("submittedAt", submittedAt);
        resp.put("reviewedAt", existingHv != null ? existingHv.getReviewedAt() : null);
        resp.put("reviewedBy", existingHv != null ? existingHv.getReviewedBy() : null);
        resp.put("waitingHours", waitingHours);
        resp.put("isOverdue", "PENDING".equalsIgnoreCase(effStatus) && waitingHours >= 48);
        resp.put("chargersListedCount", hostChargers.size());
        resp.put("chargerAddress", chargerAddr);
        resp.put("isVerifiedUser", Boolean.TRUE.equals(host.getIsVerified()));

        List<Map<String, Object>> chargers = hostChargers.stream().map(c -> {
            Map<String, Object> cm = new LinkedHashMap<>();
            cm.put("id", c.getId());
            cm.put("title", c.getTitle());
            cm.put("address", c.getAddress());
            cm.put("connectorType", c.getConnectorType() != null ? c.getConnectorType().name() : "TYPE_2");
            cm.put("powerOutputKw", c.getPowerOutputKw());
            cm.put("status", c.getStatus() != null ? c.getStatus().name() : "AVAILABLE");
            return cm;
        }).toList();

        String uid = host.getId();
        String hName = host.getFullName();
        List<Map<String, Object>> audits = auditLogRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(a -> a.getTargetEntity().contains(uid)
                        || a.getTargetEntity().contains(verifId)
                        || a.getTargetEntity().contains(hName))
                .map(this::mapAuditDto)
                .toList();

        resp.put("chargers", chargers);
        resp.put("audits", audits);
        return resp;
    }

    @Transactional
    public Map<String, Object> decideVerification(UserPrincipal principal, String idOrUserId, Map<String, String> body) {
        String decision = body.getOrDefault("decision", "").toUpperCase();
        String reason = body.getOrDefault("reason", "Administrative KYC review");
        String note = body.getOrDefault("messageToHost", reason);

        Map<String, Object> detail = getVerificationDetail(idOrUserId);
        String userId = String.valueOf(detail.get("userId"));
        User host = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Host user not found"));

        HostVerification hv = verificationRepository.findByUserId(userId).orElseGet(() -> HostVerification.builder()
                .id(String.valueOf(detail.get("id")))
                .userId(userId)
                .idType(String.valueOf(detail.get("idType")))
                .maskedIdNumber(String.valueOf(detail.get("maskedIdNumber")))
                .ebConsumerNo(String.valueOf(detail.get("ebConsumerNo")))
                .address(String.valueOf(detail.get("address")))
                .pincode(String.valueOf(detail.get("pincode")))
                .submittedAt(host.getCreatedAt() != null ? host.getCreatedAt() : LocalDateTime.now())
                .build());

        String oldStatus = hv.getStatus() != null ? hv.getStatus() : (Boolean.TRUE.equals(host.getIsVerified()) ? "APPROVED" : "PENDING");
        String newStatus;
        String auditAction;

        switch (decision) {
            case "APPROVE" -> {
                newStatus = "APPROVED";
                auditAction = "HOST_KYC_APPROVED";
                host.setIsVerified(true);
            }
            case "REJECT" -> {
                newStatus = "REJECTED";
                auditAction = "HOST_KYC_REJECTED";
                host.setIsVerified(false);
            }
            case "REQUEST_INFO" -> {
                newStatus = "INFO_REQUESTED";
                auditAction = "HOST_KYC_INFO_REQUESTED";
            }
            default -> throw new ApiException(HttpStatus.BAD_REQUEST, "Unsupported KYC decision: " + decision);
        }

        userRepository.save(host);
        blacklistService.evictUserSession(host.getId());

        hv.setStatus(newStatus);
        hv.setReviewNote(note);
        hv.setReviewedAt(LocalDateTime.now());
        hv.setReviewedBy(principal != null ? principal.getEmail() : "Admin");
        verificationRepository.save(hv);

        AdminAuditLog audit = recordAudit(
                principal,
                auditAction,
                "Host #" + host.getId() + " (" + host.getFullName() + ")",
                "KYC",
                reason,
                oldStatus,
                newStatus
        );

        Map<String, Object> out = getVerificationDetail(host.getId());
        out.put("auditId", audit.getId());
        return out;
    }

    @Transactional
    public Map<String, Object> logSensitiveReveal(UserPrincipal principal, String idOrUserId) {
        Map<String, Object> detail = getVerificationDetail(idOrUserId);
        AdminAuditLog audit = recordAudit(
                principal,
                "SENSITIVE_DATA_REVEALED",
                "Verification #" + detail.get("id") + " (" + detail.get("hostName") + ")",
                "KYC",
                "Administrator unmasked KYC identifier for compliance verification",
                "Masked: " + detail.get("maskedIdNumber"),
                "Unmasked inspection logged"
        );
        return Map.of("auditId", audit.getId(), "revealedId", detail.get("maskedIdNumber"));
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 3. Users Directory & Moderation
    // ──────────────────────────────────────────────────────────────────────────

    @Transactional(readOnly = true)
    public AdminQueryRepository.PagedResult getUsersPaged(String roleFilter, String statusFilter, String search, int page, int limit) {
        return adminQueryRepository.findUsersPaged(roleFilter, statusFilter, search, page, limit);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getUserDetail(String userId) {
        User u = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found"));

        UserModerationState mod = moderationRepository.findById(userId).orElse(null);
        boolean suspended = mod != null && Boolean.TRUE.equals(mod.getIsSuspended());
        Double avgRating = reviewRepository.getAverageRatingForUser(userId);
        List<Booking> relatedBookings = bookingRepository.findAll().stream()
                .filter(b -> (b.getDriver() != null && userId.equals(b.getDriver().getId()))
                        || (b.getCharger() != null && b.getCharger().getHost() != null && userId.equals(b.getCharger().getHost().getId())))
                .toList();

        Map<String, Object> detail = new LinkedHashMap<>();
        detail.put("id", u.getId());
        detail.put("name", u.getFullName());
        detail.put("email", u.getEmail());
        detail.put("phone", u.getPhoneNumber() != null ? u.getPhoneNumber() : "Not provided");
        detail.put("maskedPhone", maskPhone(u.getPhoneNumber()));
        detail.put("role", u.getRole() != null ? u.getRole().name() : "DRIVER");
        detail.put("isVerified", Boolean.TRUE.equals(u.getIsVerified()));
        detail.put("walletBalance", u.getWalletBalance() != null ? u.getWalletBalance() : BigDecimal.ZERO);
        detail.put("joined", u.getCreatedAt());
        detail.put("bookingsCount", relatedBookings.size());
        detail.put("rating", avgRating != null ? Math.round(avgRating * 10.0) / 10.0 : null);
        detail.put("status", suspended ? "Suspended" : "Active");
        detail.put("suspensionReason", mod != null ? mod.getSuspensionReason() : null);
        detail.put("failedCheckinAttempts", mod != null && mod.getFailedCheckinAttempts() != null ? mod.getFailedCheckinAttempts() : 0);

        List<Map<String, Object>> userChargers = chargerRepository.findByHostId(userId).stream().map(c -> {
            Map<String, Object> cm = new LinkedHashMap<>();
            cm.put("id", c.getId());
            cm.put("title", c.getTitle());
            cm.put("address", c.getAddress());
            cm.put("powerOutputKw", c.getPowerOutputKw());
            cm.put("connectorType", c.getConnectorType() != null ? c.getConnectorType().name() : "TYPE_2");
            cm.put("status", c.getStatus() != null ? c.getStatus().name() : "AVAILABLE");
            return cm;
        }).toList();

        List<Map<String, Object>> userBookings = relatedBookings.stream()
                .sorted(Comparator.comparing(Booking::getStartTime).reversed())
                .limit(20)
                .map(b -> {
                    Map<String, Object> bm = new LinkedHashMap<>();
                    bm.put("id", b.getId());
                    bm.put("chargerName", b.getCharger() != null ? b.getCharger().getTitle() : "Charger");
                    bm.put("startTime", b.getStartTime());
                    bm.put("endTime", b.getEndTime());
                    bm.put("status", b.getStatus() != null ? b.getStatus().name() : "CONFIRMED");
                    bm.put("amount", b.getFinalCost() != null ? b.getFinalCost() : b.getEstimatedCost());
                    return bm;
                }).toList();

        List<Map<String, Object>> userAudits = auditLogRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(a -> a.getTargetEntity().contains(userId) || a.getTargetEntity().contains(u.getFullName()))
                .map(this::mapAuditDto)
                .toList();

        detail.put("chargers", userChargers);
        detail.put("bookings", userBookings);
        detail.put("audits", userAudits);
        return detail;
    }

    @Transactional
    public Map<String, Object> updateUserModeration(UserPrincipal principal, String userId, Map<String, Object> body) {
        User u = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found"));

        String action = String.valueOf(body.getOrDefault("action", "")).toUpperCase();
        String reason = String.valueOf(body.getOrDefault("reason", "Administrative update"));

        UserModerationState mod = moderationRepository.findById(userId).orElseGet(() -> UserModerationState.builder()
                .userId(userId)
                .isSuspended(false)
                .failedCheckinAttempts(0)
                .build());

        String auditAction;
        String beforeVal = Boolean.TRUE.equals(mod.getIsSuspended()) ? "Suspended" : "Active";
        String afterVal = beforeVal;

        switch (action) {
            case "SUSPEND" -> {
                mod.setIsSuspended(true);
                mod.setSuspensionReason(reason);
                auditAction = "USER_SUSPENDED";
                afterVal = "Suspended";
            }
            case "REACTIVATE" -> {
                mod.setIsSuspended(false);
                mod.setSuspensionReason(null);
                auditAction = "USER_REACTIVATED";
                afterVal = "Active";
            }
            case "RESET_LOCKOUT" -> {
                mod.setFailedCheckinAttempts(0);
                auditAction = "CHECKIN_LOCKOUT_RESET";
                beforeVal = "Lockout active";
                afterVal = "0 attempts";
            }
            case "VERIFY" -> {
                u.setIsVerified(true);
                userRepository.save(u);
                blacklistService.evictUserSession(u.getId());
                auditAction = "USER_MANUALLY_VERIFIED";
                beforeVal = "Unverified";
                afterVal = "Verified";
            }
            default -> throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid user moderation action: " + action);
        }

        moderationRepository.save(mod);
        AdminAuditLog audit = recordAudit(
                principal,
                auditAction,
                "User #" + u.getId() + " (" + u.getFullName() + ")",
                "USER",
                reason,
                beforeVal,
                afterVal
        );

        Map<String, Object> out = getUserDetail(userId);
        out.put("auditId", audit.getId());
        return out;
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 4. Chargers Registry & Moderation
    // ──────────────────────────────────────────────────────────────────────────

    @Transactional(readOnly = true)
    public AdminQueryRepository.PagedResult getChargersPaged(String statusFilter, String connectorFilter, String powerFilter, String search, int page, int limit) {
        return adminQueryRepository.findChargersPaged(statusFilter, connectorFilter, powerFilter, search, page, limit);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getChargerDetail(String chargerId) {
        Charger c = chargerRepository.findById(chargerId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Charger not found"));

        List<Booking> chargerBookings = bookingRepository.findByChargerId(chargerId);
        Double avgRating = c.getHost() != null ? reviewRepository.getAverageRatingForUser(c.getHost().getId()) : null;

        Map<String, Object> detail = new LinkedHashMap<>();
        detail.put("id", c.getId());
        detail.put("name", c.getTitle());
        detail.put("address", c.getAddress());
        detail.put("latitude", c.getLatitude());
        detail.put("longitude", c.getLongitude());
        detail.put("hostId", c.getHost() != null ? c.getHost().getId() : null);
        detail.put("hostName", c.getHost() != null ? c.getHost().getFullName() : "Host");
        detail.put("hostEmail", c.getHost() != null ? c.getHost().getEmail() : "");
        detail.put("hostVerified", c.getHost() != null && Boolean.TRUE.equals(c.getHost().getIsVerified()));
        detail.put("connector", c.getConnectorType() != null ? c.getConnectorType().name() : "TYPE_2");
        detail.put("powerKw", c.getPowerOutputKw() != null ? c.getPowerOutputKw() : 7.4);
        detail.put("powerOutputKw", c.getPowerOutputKw());
        detail.put("pricingModel", c.getPricingModel() != null ? c.getPricingModel().name() : "PER_KWH");
        detail.put("pricePerKwh", c.getPricePerKwh());
        detail.put("pricePerHour", c.getPricePerHour());
        detail.put("status", c.getStatus() != null ? c.getStatus().name() : "AVAILABLE");
        detail.put("bookingsCount", chargerBookings.size());
        detail.put("rating", avgRating != null ? Math.round(avgRating * 10.0) / 10.0 : null);
        detail.put("createdAt", c.getCreatedAt());

        List<Map<String, Object>> bookings = chargerBookings.stream()
                .sorted(Comparator.comparing(Booking::getStartTime).reversed())
                .limit(20)
                .map(b -> {
                    Map<String, Object> bm = new LinkedHashMap<>();
                    bm.put("id", b.getId());
                    bm.put("driverName", b.getDriver() != null ? b.getDriver().getFullName() : "Driver");
                    bm.put("startTime", b.getStartTime());
                    bm.put("endTime", b.getEndTime());
                    bm.put("status", b.getStatus() != null ? b.getStatus().name() : "CONFIRMED");
                    bm.put("amount", b.getFinalCost() != null ? b.getFinalCost() : b.getEstimatedCost());
                    return bm;
                }).toList();

        List<Map<String, Object>> audits = auditLogRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(a -> a.getTargetEntity().contains(chargerId) || a.getTargetEntity().contains(c.getTitle()))
                .map(this::mapAuditDto)
                .toList();

        detail.put("accessInstructions", c.getAccessInstructions());
        detail.put("bookings", bookings);
        detail.put("audits", audits);
        return detail;
    }

    @Transactional
    public Map<String, Object> updateChargerStatus(UserPrincipal principal, String chargerId, Map<String, String> body) {
        Charger c = chargerRepository.findById(chargerId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Charger not found"));

        String rawStatus = body.getOrDefault("status", "");
        String reason = body.getOrDefault("reason", "Administrative charger moderation");
        ChargerStatus nextStatus = ChargerStatus.fromString(rawStatus);
        String prevStatus = c.getStatus() != null ? c.getStatus().name() : "AVAILABLE";

        c.setStatus(nextStatus);
        chargerRepository.save(c);

        String auditAction = (nextStatus == ChargerStatus.OFFLINE || nextStatus == ChargerStatus.MAINTENANCE)
                ? "CHARGER_TAKEN_OFFLINE"
                : "CHARGER_ACTIVATED";

        AdminAuditLog audit = recordAudit(
                principal,
                auditAction,
                "Charger #" + c.getId() + " (" + c.getTitle() + ")",
                "CHARGER",
                reason,
                prevStatus,
                nextStatus.name()
        );

        Map<String, Object> out = getChargerDetail(chargerId);
        out.put("auditId", audit.getId());
        return out;
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 5. Bookings Ledger & Intervention
    // ──────────────────────────────────────────────────────────────────────────

    @Transactional(readOnly = true)
    public AdminQueryRepository.PagedResult getBookingsPaged(String statusFilter, String search, int page, int limit) {
        return adminQueryRepository.findBookingsPaged(statusFilter, search, page, limit);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getBookingDetail(String bookingId) {
        Booking b = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Booking not found"));

        ChargingSession sess = sessionRepository.findByBookingId(bookingId).orElse(null);
        boolean isDisputed = disputeRepository.findAll().stream()
                .anyMatch(d -> bookingId.equals(d.getBookingId()) && !"RESOLVED".equalsIgnoreCase(d.getStatus()));

        Map<String, Object> detail = new LinkedHashMap<>();
        detail.put("id", b.getId());
        detail.put("driverId", b.getDriver() != null ? b.getDriver().getId() : null);
        detail.put("driverName", b.getDriver() != null ? b.getDriver().getFullName() : "Driver");
        detail.put("driverEmail", b.getDriver() != null ? b.getDriver().getEmail() : "");
        detail.put("chargerId", b.getCharger() != null ? b.getCharger().getId() : null);
        detail.put("chargerName", b.getCharger() != null ? b.getCharger().getTitle() : "Station");
        detail.put("chargerAddress", b.getCharger() != null ? b.getCharger().getAddress() : "");
        detail.put("hostId", b.getCharger() != null && b.getCharger().getHost() != null ? b.getCharger().getHost().getId() : null);
        detail.put("hostName", b.getCharger() != null && b.getCharger().getHost() != null ? b.getCharger().getHost().getFullName() : "Host");
        detail.put("startTime", b.getStartTime());
        detail.put("endTime", b.getEndTime());
        detail.put("status", b.getStatus() != null ? b.getStatus().name() : "CONFIRMED");
        detail.put("estimatedCost", b.getEstimatedCost());
        detail.put("finalCost", b.getFinalCost());
        detail.put("amount", b.getFinalCost() != null ? b.getFinalCost() : b.getEstimatedCost());
        detail.put("isCheckedIn", Boolean.TRUE.equals(b.getIsCheckedIn()));
        detail.put("energyDeliveredKwh", sess != null ? sess.getEnergyDeliveredKwh() : 0.0);
        detail.put("sessionStatus", sess != null && sess.getSessionStatus() != null ? sess.getSessionStatus().name() : null);
        detail.put("isDisputed", isDisputed);
        detail.put("createdAt", b.getCreatedAt());

        Optional<PaymentRecord> payment = paymentRepository.findBySessionBookingId(bookingId);
        payment.ifPresent(p -> {
            Map<String, Object> pm = new LinkedHashMap<>();
            pm.put("id", p.getId());
            pm.put("amount", p.getAmount());
            pm.put("method", p.getPaymentMethod() != null ? p.getPaymentMethod().name() : "UPI_QR");
            pm.put("status", p.getPaymentStatus() != null ? p.getPaymentStatus().name() : "CREATED");
            pm.put("razorpayOrderId", p.getRazorpayOrderId());
            pm.put("razorpayPaymentId", p.getRazorpayPaymentId());
            pm.put("completedAt", p.getCompletedAt());
            detail.put("payment", pm);
        });
        detail.put("audits", auditLogRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(a -> a.getTargetEntity().contains(bookingId))
                .map(this::mapAuditDto)
                .toList());
        return detail;
    }

    @Transactional
    public Map<String, Object> forceCancelBooking(UserPrincipal principal, String bookingId, Map<String, String> body) {
        Booking b = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Booking not found"));

        String reason = body.getOrDefault("reason", "Administrative cancellation");
        String refundChoice = body.getOrDefault("refundChoice", "NONE").toUpperCase();
        String prevStatus = b.getStatus() != null ? b.getStatus().name() : "CONFIRMED";

        b.setStatus(BookingStatus.CANCELLED);
        bookingRepository.save(b);

        if ("FULL".equals(refundChoice) && b.getDriver() != null) {
            BigDecimal refundAmt = b.getFinalCost() != null ? b.getFinalCost() : b.getEstimatedCost();
            if (refundAmt != null && refundAmt.compareTo(BigDecimal.ZERO) > 0) {
                User driver = b.getDriver();
                BigDecimal current = driver.getWalletBalance() != null ? driver.getWalletBalance() : BigDecimal.ZERO;
                driver.setWalletBalance(current.add(refundAmt));
                userRepository.save(driver);
            }
        }

        AdminAuditLog audit = recordAudit(
                principal,
                "BOOKING_FORCE_CANCELLED",
                "Booking #" + b.getId(),
                "BOOKING",
                reason + " [Refund: " + refundChoice + "]",
                prevStatus,
                "CANCELLED"
        );

        Map<String, Object> out = getBookingDetail(bookingId);
        out.put("auditId", audit.getId());
        return out;
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 6. Disputes Arbitration
    // ──────────────────────────────────────────────────────────────────────────

    @Transactional(readOnly = true)
    public AdminQueryRepository.PagedResult getDisputesPaged(String categoryFilter, String statusFilter, String search, int page, int limit) {
        return adminQueryRepository.findDisputesPaged(categoryFilter, statusFilter, search, page, limit);
    }

    @Transactional
    public Map<String, Object> createDispute(UserPrincipal principal, Map<String, Object> body) {
        String bookingId = String.valueOf(body.getOrDefault("bookingId", "")).trim();
        String category = String.valueOf(body.getOrDefault("category", "Charger unavailable"));
        String title = String.valueOf(body.getOrDefault("title", "Dispute on booking " + bookingId));
        String description = String.valueOf(body.getOrDefault("description", ""));

        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Booking not found for dispute: " + bookingId));

        BigDecimal amt = booking.getFinalCost() != null ? booking.getFinalCost() : booking.getEstimatedCost();
        String disputeId = "DSP-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase();

        AdminDispute dispute = AdminDispute.builder()
                .id(disputeId)
                .bookingId(booking.getId())
                .category(category)
                .title(title)
                .description(description)
                .driverId(booking.getDriver() != null ? booking.getDriver().getId() : null)
                .driverName(booking.getDriver() != null ? booking.getDriver().getFullName() : "Driver")
                .hostId(booking.getCharger() != null && booking.getCharger().getHost() != null ? booking.getCharger().getHost().getId() : null)
                .hostName(booking.getCharger() != null && booking.getCharger().getHost() != null ? booking.getCharger().getHost().getFullName() : "Host")
                .chargerTitle(booking.getCharger() != null ? booking.getCharger().getTitle() : "Station")
                .amountInDispute(amt != null ? amt : BigDecimal.ZERO)
                .status("OPEN")
                .openedAt(LocalDateTime.now())
                .build();

        disputeRepository.save(dispute);
        AdminAuditLog audit = recordAudit(principal, "DISPUTE_OPENED", "Dispute #" + disputeId + " (" + bookingId + ")", "DISPUTE", title, null, "OPEN");

        Map<String, Object> out = getDisputeDetail(disputeId);
        out.put("auditId", audit.getId());
        return out;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getDisputeDetail(String disputeId) {
        AdminDispute d = disputeRepository.findById(disputeId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Dispute not found"));
        long hoursOpen = Math.max(0, ChronoUnit.HOURS.between(d.getOpenedAt(), LocalDateTime.now()));
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", d.getId());
        m.put("bookingId", d.getBookingId());
        m.put("category", d.getCategory());
        m.put("title", d.getTitle());
        m.put("description", d.getDescription());
        m.put("driverId", d.getDriverId());
        m.put("driverName", d.getDriverName());
        m.put("hostId", d.getHostId());
        m.put("hostName", d.getHostName());
        m.put("chargerTitle", d.getChargerTitle());
        m.put("amountInDispute", d.getAmountInDispute());
        m.put("status", d.getStatus());
        m.put("resolutionOutcome", d.getResolutionOutcome());
        m.put("driverRefundAmount", d.getDriverRefundAmount());
        m.put("hostPayoutAmount", d.getHostPayoutAmount());
        m.put("resolutionNotes", d.getResolutionNotes());
        m.put("openedAt", d.getOpenedAt());
        m.put("resolvedAt", d.getResolvedAt());
        m.put("waitingHours", hoursOpen);
        m.put("isOverdue", !"RESOLVED".equalsIgnoreCase(d.getStatus()) && hoursOpen >= 48);
        return m;
    }

    @Transactional
    public Map<String, Object> resolveDispute(UserPrincipal principal, String disputeId, Map<String, Object> body) {
        AdminDispute dispute = disputeRepository.findById(disputeId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Dispute not found"));

        String nextStatus = String.valueOf(body.getOrDefault("status", "RESOLVED")).toUpperCase();
        if ("UNDER_REVIEW".equals(nextStatus)) {
            dispute.setStatus("UNDER_REVIEW");
            disputeRepository.save(dispute);
            AdminAuditLog audit = recordAudit(principal, "DISPUTE_UNDER_REVIEW", "Dispute #" + disputeId, "DISPUTE", "Moved dispute to active arbitration review", "OPEN", "UNDER_REVIEW");
            Map<String, Object> out = getDisputeDetail(disputeId);
            out.put("auditId", audit.getId());
            return out;
        }

        String outcome = String.valueOf(body.getOrDefault("outcome", "FULL_DRIVER"));
        String notes = String.valueOf(body.getOrDefault("resolutionNotes", ""));
        if (notes.trim().length() < 5) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Resolution justification notes must be at least 5 characters.");
        }

        BigDecimal driverRefund = new BigDecimal(String.valueOf(body.getOrDefault("driverRefundAmount", "0")));
        BigDecimal hostPayout = new BigDecimal(String.valueOf(body.getOrDefault("hostPayoutAmount", "0")));

        if (driverRefund.compareTo(BigDecimal.ZERO) > 0 && StringUtils.hasText(dispute.getDriverId())) {
            userRepository.findById(dispute.getDriverId()).ifPresent(driver -> {
                BigDecimal cur = driver.getWalletBalance() != null ? driver.getWalletBalance() : BigDecimal.ZERO;
                driver.setWalletBalance(cur.add(driverRefund));
                userRepository.save(driver);
            });
        }

        if (hostPayout.compareTo(BigDecimal.ZERO) > 0 && StringUtils.hasText(dispute.getHostId())) {
            userRepository.findById(dispute.getHostId()).ifPresent(host -> {
                BigDecimal cur = host.getWalletBalance() != null ? host.getWalletBalance() : BigDecimal.ZERO;
                host.setWalletBalance(cur.add(hostPayout));
                userRepository.save(host);
            });
        }

        dispute.setStatus("RESOLVED");
        dispute.setResolutionOutcome(outcome);
        dispute.setDriverRefundAmount(driverRefund);
        dispute.setHostPayoutAmount(hostPayout);
        dispute.setResolutionNotes(notes);
        dispute.setResolvedAt(LocalDateTime.now());
        disputeRepository.save(dispute);

        AdminAuditLog audit = recordAudit(
                principal,
                "DISPUTE_RESOLVED",
                "Dispute #" + dispute.getId() + " (" + dispute.getBookingId() + ")",
                "DISPUTE",
                "Outcome: " + outcome + ". Driver refund: ₹" + driverRefund + ", Host payout: ₹" + hostPayout + ". Note: " + notes,
                "OPEN",
                "RESOLVED"
        );

        Map<String, Object> out = getDisputeDetail(disputeId);
        out.put("auditId", audit.getId());
        return out;
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 7. Payments & Settlements
    // ──────────────────────────────────────────────────────────────────────────

    @Transactional(readOnly = true)
    public AdminQueryRepository.PagedResult getPaymentsPaged(String tab, int page, int limit) {
        PlatformSettings settings = getOrCreateSettings();
        double commissionPct = settings.getCommissionPct() != null ? settings.getCommissionPct() : 12.0;
        return adminQueryRepository.findPaymentsPaged(tab, commissionPct, page, limit);
    }

    @Transactional
    public Map<String, Object> issueRefund(UserPrincipal principal, Map<String, Object> body) {
        String bookingId = String.valueOf(body.getOrDefault("bookingId", "")).trim();
        BigDecimal amount = new BigDecimal(String.valueOf(body.getOrDefault("amount", "0")));
        String reason = String.valueOf(body.getOrDefault("reason", "")).trim();

        if (!StringUtils.hasText(bookingId) || amount.compareTo(BigDecimal.ZERO) <= 0 || reason.length() < 5) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Valid booking ID, positive refund amount, and justification reason are required.");
        }

        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Booking not found: " + bookingId));

        User driver = booking.getDriver();
        if (driver != null) {
            BigDecimal current = driver.getWalletBalance() != null ? driver.getWalletBalance() : BigDecimal.ZERO;
            driver.setWalletBalance(current.add(amount));
            userRepository.save(driver);
        }

        AdminAuditLog audit = recordAudit(
                principal,
                "REFUND_ISSUED",
                "Booking #" + bookingId + (driver != null ? " (" + driver.getFullName() + ")" : ""),
                "PAYMENT",
                "Amount: ₹" + amount + ". Reason: " + reason,
                null,
                "Wallet credited ₹" + amount
        );

        return Map.of(
                "auditId", audit.getId(),
                "bookingId", bookingId,
                "amount", amount,
                "driverName", driver != null ? driver.getFullName() : "Driver"
        );
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 8. Grid Analytics & Heat Map
    // ──────────────────────────────────────────────────────────────────────────

    @Transactional(readOnly = true)
    public AdminQueryRepository.PagedResult getAnalyticsPaged(String range, int page, int limit) {
        LocalDateTime cutoff = switch (range != null ? range.toLowerCase() : "30d") {
            case "7d" -> LocalDateTime.now().minusDays(7);
            case "90d" -> LocalDateTime.now().minusDays(90);
            case "all" -> LocalDateTime.of(2020, 1, 1, 0, 0);
            default -> LocalDateTime.now().minusDays(30);
        };

        List<Charger> chargers = chargerRepository.findAll();
        List<Booking> bookings = bookingRepository.findAll().stream()
                .filter(b -> b.getCreatedAt() == null || !b.getCreatedAt().isBefore(cutoff))
                .toList();
        List<ChargingSession> sessions = sessionRepository.findAll().stream()
                .filter(s -> s.getActualStartTime() == null || !s.getActualStartTime().isBefore(cutoff))
                .toList();
        List<PaymentRecord> payments = paymentRepository.findAll().stream()
                .filter(p -> p.getCreatedAt() == null || !p.getCreatedAt().isBefore(cutoff))
                .toList();
        PlatformSettings settings = getOrCreateSettings();

        BigDecimal gmv = payments.stream()
                .filter(p -> p.getPaymentStatus() == PaymentStatus.CAPTURED || p.getPaymentStatus() == PaymentStatus.AUTHORIZED)
                .map(PaymentRecord::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        if (gmv.compareTo(BigDecimal.ZERO) == 0) {
            gmv = bookings.stream()
                    .filter(b -> b.getStatus() == BookingStatus.COMPLETED)
                    .map(b -> b.getFinalCost() != null ? b.getFinalCost() : b.getEstimatedCost())
                    .filter(Objects::nonNull)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
        }

        double commissionPct = settings.getCommissionPct() != null ? settings.getCommissionPct() : 12.0;
        BigDecimal netCommission = gmv.multiply(BigDecimal.valueOf(commissionPct / 100.0)).setScale(2, RoundingMode.HALF_UP);
        double energyDelivered = sessions.stream()
                .mapToDouble(s -> s.getEnergyDeliveredKwh() != null ? s.getEnergyDeliveredKwh() : 0.0)
                .sum();
        double co2Prevented = Math.round(energyDelivered * 0.71 * 10.0) / 10.0;

        long activeChargers = chargers.stream().filter(c -> c.getStatus() != ChargerStatus.OFFLINE).count();
        double utilizationPct = chargers.isEmpty() ? 0.0 : Math.min(100.0, Math.round(((double) bookings.size() / Math.max(1, chargers.size() * 4)) * 1000.0) / 10.0);

        int[] hours = {6, 8, 10, 12, 14, 16, 18, 20, 22};
        Map<Integer, Long> hourCounts = new HashMap<>();
        long maxHourCount = 1;
        for (Booking b : bookings) {
            if (b.getStartTime() == null) continue;
            int bucket = (b.getStartTime().getHour() / 2) * 2;
            long val = hourCounts.merge(bucket, 1L, Long::sum);
            if (val > maxHourCount) maxHourCount = val;
        }
        List<Map<String, Object>> hourlyLoad = new ArrayList<>();
        for (int h : hours) {
            long cnt = hourCounts.getOrDefault(h, 0L);
            int pct = (int) Math.round((cnt * 100.0) / maxHourCount);
            hourlyLoad.add(Map.of(
                    "hour", String.format("%02d:00", h),
                    "count", cnt,
                    "pct", pct
            ));
        }

        Map<String, Long> connectorCounts = chargers.stream()
                .collect(Collectors.groupingBy(
                        c -> c.getConnectorType() != null ? c.getConnectorType().name() : "TYPE_2",
                        Collectors.counting()
                ));

        AdminQueryRepository.PagedResult stationsPage = adminQueryRepository.findStationUtilizationPaged(cutoff, page, limit);

        Map<String, Object> summaryMeta = new LinkedHashMap<>();
        summaryMeta.put("range", range);
        summaryMeta.put("gmv", gmv);
        summaryMeta.put("netCommission", netCommission);
        summaryMeta.put("commissionPct", commissionPct);
        summaryMeta.put("energyDeliveredKwh", Math.round(energyDelivered * 100.0) / 100.0);
        summaryMeta.put("co2SavedKg", co2Prevented);
        summaryMeta.put("networkUtilizationPct", utilizationPct);
        summaryMeta.put("activeChargers", activeChargers);
        summaryMeta.put("totalChargers", chargers.size());
        summaryMeta.put("hourlyLoad", hourlyLoad);
        summaryMeta.put("connectorCounts", connectorCounts);

        return new AdminQueryRepository.PagedResult(stationsPage.rows(), stationsPage.pagination(), summaryMeta);
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 9. Settings & Audit Log
    // ──────────────────────────────────────────────────────────────────────────

    @Transactional(readOnly = true)
    public PlatformSettings getSettings() {
        return getOrCreateSettings();
    }

    @Transactional
    public Map<String, Object> updateSettings(UserPrincipal principal, PlatformSettings incoming) {
        PlatformSettings current = getOrCreateSettings();
        if (incoming.getMaxAdvanceDays() != null) current.setMaxAdvanceDays(incoming.getMaxAdvanceDays());
        if (incoming.getFreeCancellationHours() != null) current.setFreeCancellationHours(incoming.getFreeCancellationHours());
        if (incoming.getCheckinGraceMins() != null) current.setCheckinGraceMins(incoming.getCheckinGraceMins());
        if (incoming.getMaxFailedCheckins() != null) current.setMaxFailedCheckins(incoming.getMaxFailedCheckins());
        if (incoming.getCommissionPct() != null) current.setCommissionPct(incoming.getCommissionPct());
        if (incoming.getGstPct() != null) current.setGstPct(incoming.getGstPct());
        if (incoming.getAutoPayoutThreshold() != null) current.setAutoPayoutThreshold(incoming.getAutoPayoutThreshold());
        if (incoming.getGeofenceRadiusMeters() != null) current.setGeofenceRadiusMeters(incoming.getGeofenceRadiusMeters());
        if (incoming.getRequireEbBillKyc() != null) current.setRequireEbBillKyc(incoming.getRequireEbBillKyc());
        if (incoming.getMaintenanceMode() != null) current.setMaintenanceMode(incoming.getMaintenanceMode());
        current.setUpdatedBy(principal != null ? principal.getEmail() : "Admin");
        current.setUpdatedAt(LocalDateTime.now());

        PlatformSettings saved = settingsRepository.save(current);
        AdminAuditLog audit = recordAudit(
                principal,
                "PLATFORM_SETTINGS_UPDATED",
                "Global System Parameters",
                "SETTINGS",
                "Updated booking rules, commission (" + saved.getCommissionPct() + "%), and geofence tolerances",
                null,
                "Saved by " + saved.getUpdatedBy()
        );

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("settings", saved);
        res.put("auditId", audit.getId());
        return res;
    }

    @Transactional(readOnly = true)
    public AdminQueryRepository.PagedResult getAuditLogsPaged(String actionFilter, String search, int page, int limit) {
        return adminQueryRepository.findAuditLogsPaged(actionFilter, search, page, limit);
    }
}
