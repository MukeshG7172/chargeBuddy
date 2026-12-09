package com.chargeshare.admin.repository;

import com.chargeshare.user.dto.PaginationMeta;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.Date;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Repository
@RequiredArgsConstructor
public class AdminQueryRepository {

    private static final int MAX_PAGE_SIZE = 100;
    private static final ObjectMapper DOC_MAPPER = new ObjectMapper();
    private final NamedParameterJdbcTemplate jdbc;

    public record PagedResult(List<Map<String, Object>> rows, PaginationMeta pagination, Map<String, Object> meta) {}

    public int clampLimit(int limit) {
        return Math.min(Math.max(1, limit), MAX_PAGE_SIZE);
    }

    private String toLikePattern(String search) {
        if (!StringUtils.hasText(search)) return null;
        return "%" + search.trim().toLowerCase() + "%";
    }

    private String maskPhone(String phone) {
        if (!StringUtils.hasText(phone) || phone.length() < 4) return "Not provided";
        return "•••• ••" + phone.substring(phone.length() - 4);
    }

    private LocalDateTime toLocalDateTime(Object ts) {
        if (ts instanceof Timestamp t) return t.toLocalDateTime();
        if (ts instanceof LocalDateTime ldt) return ldt;
        return null;
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 1. Host Verifications (Paginated)
    // ──────────────────────────────────────────────────────────────────────────

    public PagedResult findVerificationsPaged(String status, String search, int page, int limit) {
        int safeLimit = clampLimit(limit);
        String normStatus = StringUtils.hasText(status) ? status.trim().toUpperCase() : "ALL";
        String like = toLikePattern(search);

        String effectiveExpr = "UPPER(COALESCE(NULLIF(hv.status, ''), 'PENDING'))";

        StringBuilder where = new StringBuilder(" WHERE u.role::text = 'HOST' ");
        MapSqlParameterSource params = new MapSqlParameterSource();

        if ("PENDING".equals(normStatus)) {
            where.append(" AND ").append(effectiveExpr).append(" IN ('PENDING', 'INFO_REQUESTED') ");
        } else if (!"ALL".equals(normStatus)) {
            where.append(" AND ").append(effectiveExpr).append(" = :status ");
            params.addValue("status", normStatus);
        }

        if (like != null) {
            where.append(" AND (LOWER(COALESCE(hv.full_name, u.\"fullName\")) LIKE :q OR LOWER(u.email) LIKE :q OR LOWER(COALESCE(hv.contact_number, u.\"phoneNumber\", '')) LIKE :q OR LOWER(COALESCE(hv.id, u.id)) LIKE :q OR LOWER(COALESCE(hv.charger_location, hv.address, '')) LIKE :q OR EXISTS (SELECT 1 FROM chargers ch WHERE ch.\"hostId\" = u.id AND (LOWER(COALESCE(ch.address, '')) LIKE :q OR LOWER(COALESCE(ch.title, '')) LIKE :q))) ");
            params.addValue("q", like);
        }

        // Tab counts (unfiltered by status, filtered by search)
        MapSqlParameterSource countAllParams = new MapSqlParameterSource();
        StringBuilder countAllWhere = new StringBuilder(" WHERE u.role::text = 'HOST' ");
        if (like != null) {
            countAllWhere.append(" AND (LOWER(COALESCE(hv.full_name, u.\"fullName\")) LIKE :q OR LOWER(u.email) LIKE :q OR LOWER(COALESCE(hv.contact_number, u.\"phoneNumber\", '')) LIKE :q OR LOWER(COALESCE(hv.id, u.id)) LIKE :q OR LOWER(COALESCE(hv.charger_location, hv.address, '')) LIKE :q OR EXISTS (SELECT 1 FROM chargers ch WHERE ch.\"hostId\" = u.id AND (LOWER(COALESCE(ch.address, '')) LIKE :q OR LOWER(COALESCE(ch.title, '')) LIKE :q))) ");
            countAllParams.addValue("q", like);
        }
        Map<String, Long> countsMap = fetchVerificationStatusCounts(effectiveExpr, countAllWhere.toString(), countAllParams);
        Map<String, Long> summaryCounts = (like == null)
                ? countsMap
                : fetchVerificationStatusCounts(effectiveExpr, " WHERE u.role::text = 'HOST' ", new MapSqlParameterSource());

        Long totalObj = jdbc.queryForObject(
                "SELECT COUNT(*) FROM users u JOIN host_verifications hv ON hv.user_id = u.id " + where,
                params, Long.class
        );
        long total = totalObj != null ? totalObj : 0L;
        PaginationMeta pagination = PaginationMeta.of(page, safeLimit, total);

        if (total == 0) {
            return new PagedResult(List.of(), pagination, Map.of(
                    "counts", countsMap,
                    "summaryCounts", summaryCounts
            ));
        }

        params.addValue("limit", pagination.getLimit());
        params.addValue("offset", (pagination.getCurrentPage() - 1) * pagination.getLimit());

        String sql = "SELECT u.id AS user_id, u.\"fullName\" AS host_name, u.email AS host_email, u.\"phoneNumber\" AS host_phone, " +
                "u.\"isVerified\" AS is_verified_user, u.\"createdAt\" AS user_created_at, " +
                "hv.id AS verif_id, hv.full_name AS kyc_full_name, hv.contact_number AS kyc_phone, " +
                "hv.id_type, hv.masked_id_number, hv.eb_consumer_no, hv.address, hv.pincode, " +
                "hv.charger_location, hv.charger_type, hv.documents_json, " +
                effectiveExpr + " AS effective_status, hv.review_note, hv.submitted_at, hv.reviewed_at, hv.reviewed_by " +
                "FROM users u JOIN host_verifications hv ON hv.user_id = u.id " +
                where +
                " ORDER BY COALESCE(hv.submitted_at, u.\"createdAt\") DESC NULLS LAST, u.id ASC " +
                " LIMIT :limit OFFSET :offset";

        List<Map<String, Object>> rawRows = jdbc.queryForList(sql, params);
        List<String> hostIds = rawRows.stream().map(r -> String.valueOf(r.get("user_id"))).toList();

        // Batch fetch chargers for just this page's hosts (<= 20)
        Map<String, List<Map<String, Object>>> chargersByHost = new HashMap<>();
        if (!hostIds.isEmpty()) {
            List<Map<String, Object>> chargerRows = jdbc.queryForList(
                    "SELECT id, \"hostId\" AS host_id, title, address, \"connectorType\"::text AS connector_type, " +
                    "\"powerOutputKw\" AS power_kw, status::text AS status " +
                    "FROM chargers WHERE \"hostId\" IN (:hostIds) ORDER BY \"createdAt\" DESC NULLS LAST, id ASC",
                    new MapSqlParameterSource("hostIds", hostIds)
            );
            for (Map<String, Object> cr : chargerRows) {
                String hid = String.valueOf(cr.get("host_id"));
                Map<String, Object> cm = new LinkedHashMap<>();
                cm.put("id", cr.get("id"));
                cm.put("title", cr.get("title"));
                cm.put("address", cr.get("address"));
                cm.put("connectorType", cr.get("connector_type") != null ? String.valueOf(cr.get("connector_type")) : "TYPE_2");
                cm.put("powerOutputKw", cr.get("power_kw"));
                cm.put("status", cr.get("status") != null ? String.valueOf(cr.get("status")) : "AVAILABLE");
                chargersByHost.computeIfAbsent(hid, k -> new ArrayList<>()).add(cm);
            }
        }

        LocalDateTime now = LocalDateTime.now();
        List<Map<String, Object>> items = new ArrayList<>();
        for (Map<String, Object> r : rawRows) {
            String uid = String.valueOf(r.get("user_id"));
            String verifId = String.valueOf(r.get("verif_id"));
            List<Map<String, Object>> hostChargers = chargersByHost.getOrDefault(uid, List.of());
            String primaryChargerAddr = hostChargers.isEmpty() || hostChargers.get(0).get("address") == null
                    ? null
                    : String.valueOf(hostChargers.get(0).get("address"));
            String hvChargerLocation = r.get("charger_location") != null ? String.valueOf(r.get("charger_location")) : null;
            String hvAddress = r.get("address") != null ? String.valueOf(r.get("address")) : null;
            String chargerLocation = StringUtils.hasText(hvChargerLocation)
                    ? hvChargerLocation
                    : (StringUtils.hasText(primaryChargerAddr) ? primaryChargerAddr : (StringUtils.hasText(hvAddress) ? hvAddress : "Not provided"));
            String chargerAddr = StringUtils.hasText(primaryChargerAddr)
                    ? primaryChargerAddr
                    : (StringUtils.hasText(hvAddress) ? hvAddress : "Not provided");

            LocalDateTime submittedAt = toLocalDateTime(r.get("submitted_at"));
            if (submittedAt == null) submittedAt = toLocalDateTime(r.get("user_created_at"));
            if (submittedAt == null) submittedAt = now;
            String effStatus = String.valueOf(r.get("effective_status"));
            long waitingHours = Math.max(0, ChronoUnit.HOURS.between(submittedAt, now));

            String kycHostName = r.get("kyc_full_name") != null && StringUtils.hasText(String.valueOf(r.get("kyc_full_name")))
                    ? String.valueOf(r.get("kyc_full_name"))
                    : String.valueOf(r.get("host_name"));
            String kycPhone = r.get("kyc_phone") != null && StringUtils.hasText(String.valueOf(r.get("kyc_phone")))
                    ? String.valueOf(r.get("kyc_phone"))
                    : (r.get("host_phone") != null ? String.valueOf(r.get("host_phone")) : "Not provided");

            String idType = r.get("id_type") != null ? String.valueOf(r.get("id_type")) : "Not submitted";
            String maskedIdNumber = r.get("masked_id_number") != null ? String.valueOf(r.get("masked_id_number")) : "Not submitted";
            String ebConsumerNo = r.get("eb_consumer_no") != null ? String.valueOf(r.get("eb_consumer_no")) : "Not submitted";
            String resolvedAddress = StringUtils.hasText(hvAddress) ? hvAddress : chargerAddr;
            String pincode = r.get("pincode") != null ? String.valueOf(r.get("pincode")) : "";
            String hvChargerType = r.get("charger_type") != null ? String.valueOf(r.get("charger_type")) : null;
            String chargerType = StringUtils.hasText(hvChargerType)
                    ? hvChargerType
                    : formatChargerTypeSummary(hostChargers);

            String docsJson = r.get("documents_json") != null ? String.valueOf(r.get("documents_json")) : null;
            List<Map<String, Object>> parsedDocs = parseStoredDocuments(docsJson, effStatus);
            if (parsedDocs.isEmpty() && r.get("id_type") != null) {
                parsedDocs = buildVerificationDocuments(
                        idType, maskedIdNumber, ebConsumerNo, resolvedAddress, pincode, effStatus, submittedAt, hostChargers.size(), chargerType
                );
            }

            Map<String, Object> item = new LinkedHashMap<>();
            item.put("id", verifId);
            item.put("userId", uid);
            item.put("hasSubmittedKyc", true);
            item.put("hostName", kycHostName);
            item.put("hostEmail", r.get("host_email"));
            item.put("hostPhone", kycPhone);
            item.put("idType", idType);
            item.put("maskedIdNumber", maskedIdNumber);
            item.put("ebConsumerNo", ebConsumerNo);
            item.put("address", resolvedAddress);
            item.put("pincode", pincode);
            item.put("status", effStatus);
            item.put("reviewNote", r.get("review_note"));
            item.put("submittedAt", submittedAt);
            item.put("reviewedAt", toLocalDateTime(r.get("reviewed_at")));
            item.put("reviewedBy", r.get("reviewed_by"));
            item.put("waitingHours", waitingHours);
            item.put("isOverdue", "PENDING".equalsIgnoreCase(effStatus) && waitingHours >= 48);
            item.put("chargersListedCount", hostChargers.size());
            item.put("chargerAddress", chargerAddr);
            item.put("chargerLocation", chargerLocation);
            item.put("chargerType", chargerType);
            item.put("primaryChargerTitle", hostChargers.isEmpty() ? null : hostChargers.get(0).get("title"));
            item.put("primaryConnectorType", hostChargers.isEmpty() ? null : hostChargers.get(0).get("connectorType"));
            item.put("primaryPowerOutputKw", hostChargers.isEmpty() ? null : hostChargers.get(0).get("powerOutputKw"));
            item.put("chargers", hostChargers);
            item.put("documents", parsedDocs);
            item.put("isVerifiedUser", Boolean.TRUE.equals(r.get("is_verified_user")));
            items.add(item);
        }

        return new PagedResult(items, pagination, Map.of(
                "counts", countsMap,
                "summaryCounts", summaryCounts
        ));
    }

    private Map<String, Long> fetchVerificationStatusCounts(String effectiveExpr, String whereClause, MapSqlParameterSource params) {
        List<Map<String, Object>> tabRows = jdbc.queryForList(
                "SELECT " + effectiveExpr + " AS eff_status, COUNT(*) AS cnt " +
                "FROM users u JOIN host_verifications hv ON hv.user_id = u.id " +
                whereClause + " GROUP BY " + effectiveExpr,
                params
        );
        long pendingCount = 0, approvedCount = 0, rejectedCount = 0, allCount = 0;
        for (Map<String, Object> tr : tabRows) {
            String s = String.valueOf(tr.get("eff_status"));
            long c = ((Number) tr.get("cnt")).longValue();
            allCount += c;
            if ("PENDING".equals(s) || "INFO_REQUESTED".equals(s)) pendingCount += c;
            else if ("APPROVED".equals(s)) approvedCount += c;
            else if ("REJECTED".equals(s)) rejectedCount += c;
        }
        return Map.of("PENDING", pendingCount, "APPROVED", approvedCount, "REJECTED", rejectedCount, "ALL", allCount);
    }

    public static String formatConnectorLabel(String connectorType) {
        if (!StringUtils.hasText(connectorType)) return "Charger";
        return switch (connectorType.trim().toUpperCase()) {
            case "TYPE_2" -> "Type 2 AC";
            case "CCS_2" -> "CCS2 DC";
            case "CHADEMO" -> "CHAdeMO";
            case "BHARAT_AC001" -> "Bharat AC001";
            case "THREE_PIN" -> "3-Pin Socket";
            default -> connectorType.replace('_', ' ');
        };
    }

    public static String formatChargerTypeSummary(List<Map<String, Object>> chargers) {
        if (chargers == null || chargers.isEmpty()) return "No charger listed";
        List<String> labels = new ArrayList<>();
        for (Map<String, Object> c : chargers) {
            String label = formatConnectorLabel(c.get("connectorType") != null ? String.valueOf(c.get("connectorType")) : null);
            Object kw = c.get("powerOutputKw");
            String full = kw != null ? label + " (" + kw + " kW)" : label;
            if (!labels.contains(full)) labels.add(full);
        }
        return labels.size() <= 2 ? String.join(" • ", labels) : labels.get(0) + " +" + (labels.size() - 1) + " more";
    }

    public static List<Map<String, Object>> buildVerificationDocuments(
            String idType,
            String maskedIdNumber,
            String ebConsumerNo,
            String address,
            String pincode,
            String verificationStatus,
            LocalDateTime submittedAt,
            int chargersCount,
            String chargerType
    ) {
        String norm = verificationStatus != null ? verificationStatus.toUpperCase() : "PENDING";
        String docStatus = switch (norm) {
            case "APPROVED" -> "VERIFIED";
            case "REJECTED" -> "REJECTED";
            case "INFO_REQUESTED" -> "INFO_REQUESTED";
            default -> "PENDING";
        };
        String fullAddress = StringUtils.hasText(pincode) && StringUtils.hasText(address) && !address.contains(pincode)
                ? address + " — " + pincode
                : address;

        Map<String, Object> govId = new LinkedHashMap<>();
        govId.put("key", "GOVERNMENT_ID");
        govId.put("label", "Government Photo ID");
        govId.put("documentType", idType);
        govId.put("referenceNumber", maskedIdNumber);
        govId.put("status", docStatus);
        govId.put("submittedAt", submittedAt);
        govId.put("requiresAuditReveal", true);
        govId.put("summary", "Host KYC identity proof on file");

        Map<String, Object> ebBill = new LinkedHashMap<>();
        ebBill.put("key", "EB_UTILITY_BILL");
        ebBill.put("label", "Electricity Board (EB) Utility Bill");
        ebBill.put("documentType", "EB Consumer Connection");
        ebBill.put("referenceNumber", ebConsumerNo);
        ebBill.put("status", docStatus);
        ebBill.put("submittedAt", submittedAt);
        ebBill.put("requiresAuditReveal", false);
        ebBill.put("summary", "Sanctioned load & tariff category check");

        Map<String, Object> premises = new LinkedHashMap<>();
        premises.put("key", "STATION_PREMISES");
        premises.put("label", "Charger Installation & Address Proof");
        premises.put("documentType", chargersCount > 0 ? chargerType : "Residential Service Address");
        premises.put("referenceNumber", fullAddress);
        premises.put("status", docStatus);
        premises.put("submittedAt", submittedAt);
        premises.put("requiresAuditReveal", false);
        premises.put("summary", chargersCount > 0 ? chargersCount + " registered station(s) linked" : "Awaiting station listing");

        return List.of(govId, ebBill, premises);
    }

    public static List<Map<String, Object>> parseStoredDocuments(String documentsJson, String verificationStatus) {
        if (!StringUtils.hasText(documentsJson)) return List.of();
        try {
            List<Map<String, Object>> parsed = DOC_MAPPER.readValue(documentsJson, new TypeReference<>() {});
            String norm = verificationStatus != null ? verificationStatus.toUpperCase() : "PENDING";
            String syncedStatus = switch (norm) {
                case "APPROVED" -> "VERIFIED";
                case "REJECTED" -> "REJECTED";
                case "INFO_REQUESTED" -> "INFO_REQUESTED";
                default -> "PENDING";
            };
            List<Map<String, Object>> out = new ArrayList<>();
            for (Map<String, Object> doc : parsed) {
                Map<String, Object> copy = new LinkedHashMap<>(doc);
                copy.put("status", syncedStatus);
                out.add(copy);
            }
            return out;
        } catch (Exception ex) {
            return List.of();
        }
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 2. Users Directory (Paginated)
    // ──────────────────────────────────────────────────────────────────────────

    public PagedResult findUsersPaged(String roleFilter, String statusFilter, String search, int page, int limit) {
        int safeLimit = clampLimit(limit);
        String like = toLikePattern(search);
        StringBuilder where = new StringBuilder(" WHERE u.role::text <> 'FLEET_DISPATCHER' ");
        MapSqlParameterSource params = new MapSqlParameterSource();

        if (StringUtils.hasText(roleFilter) && !"ALL".equalsIgnoreCase(roleFilter)) {
            where.append(" AND UPPER(u.role::text) = :role ");
            params.addValue("role", roleFilter.trim().toUpperCase());
        }
        if (StringUtils.hasText(statusFilter) && !"ALL".equalsIgnoreCase(statusFilter)) {
            if ("Suspended".equalsIgnoreCase(statusFilter)) {
                where.append(" AND COALESCE(ums.is_suspended, false) = true ");
            } else if ("Active".equalsIgnoreCase(statusFilter)) {
                where.append(" AND COALESCE(ums.is_suspended, false) = false ");
            }
        }
        if (like != null) {
            where.append(" AND (LOWER(u.\"fullName\") LIKE :q OR LOWER(u.email) LIKE :q OR LOWER(COALESCE(u.\"phoneNumber\", '')) LIKE :q OR LOWER(u.id) LIKE :q) ");
            params.addValue("q", like);
        }

        Long totalObj = jdbc.queryForObject(
                "SELECT COUNT(*) FROM users u LEFT JOIN user_moderation_state ums ON ums.user_id = u.id " + where,
                params, Long.class
        );
        long total = totalObj != null ? totalObj : 0L;
        PaginationMeta pagination = PaginationMeta.of(page, safeLimit, total);

        if (total == 0) {
            return new PagedResult(List.of(), pagination, null);
        }

        params.addValue("limit", pagination.getLimit());
        params.addValue("offset", (pagination.getCurrentPage() - 1) * pagination.getLimit());

        String sql = "SELECT u.id, u.\"fullName\" AS full_name, u.email, u.\"phoneNumber\" AS phone_number, " +
                "u.role::text AS role, u.\"isVerified\" AS is_verified, u.\"walletBalance\" AS wallet_balance, u.\"createdAt\" AS created_at, " +
                "COALESCE(ums.is_suspended, false) AS is_suspended, ums.suspension_reason, COALESCE(ums.failed_checkin_attempts, 0) AS failed_attempts " +
                "FROM users u LEFT JOIN user_moderation_state ums ON ums.user_id = u.id " +
                where +
                " ORDER BY u.\"createdAt\" DESC NULLS LAST, u.id ASC " +
                " LIMIT :limit OFFSET :offset";

        List<Map<String, Object>> rawRows = jdbc.queryForList(sql, params);
        List<String> userIds = rawRows.stream().map(r -> String.valueOf(r.get("id"))).toList();

        Map<String, Long> bookingCounts = new HashMap<>();
        Map<String, Double> avgRatings = new HashMap<>();
        if (!userIds.isEmpty()) {
            List<Map<String, Object>> dCounts = jdbc.queryForList(
                    "SELECT \"driverId\" AS uid, COUNT(*) AS cnt FROM bookings WHERE \"driverId\" IN (:ids) GROUP BY \"driverId\"",
                    new MapSqlParameterSource("ids", userIds)
            );
            for (Map<String, Object> m : dCounts) {
                bookingCounts.merge(String.valueOf(m.get("uid")), ((Number) m.get("cnt")).longValue(), Long::sum);
            }

            List<Map<String, Object>> hCounts = jdbc.queryForList(
                    "SELECT c.\"hostId\" AS uid, COUNT(*) AS cnt FROM bookings b JOIN chargers c ON c.id = b.\"chargerId\" " +
                    "WHERE c.\"hostId\" IN (:ids) GROUP BY c.\"hostId\"",
                    new MapSqlParameterSource("ids", userIds)
            );
            for (Map<String, Object> m : hCounts) {
                bookingCounts.merge(String.valueOf(m.get("uid")), ((Number) m.get("cnt")).longValue(), Long::sum);
            }

            List<Map<String, Object>> rRows = jdbc.queryForList(
                    "SELECT \"revieweeId\" AS uid, AVG(rating) AS avg_rating FROM reviews WHERE \"revieweeId\" IN (:ids) GROUP BY \"revieweeId\"",
                    new MapSqlParameterSource("ids", userIds)
            );
            for (Map<String, Object> m : rRows) {
                if (m.get("avg_rating") != null) {
                    double avg = ((Number) m.get("avg_rating")).doubleValue();
                    avgRatings.put(String.valueOf(m.get("uid")), Math.round(avg * 10.0) / 10.0);
                }
            }
        }

        List<Map<String, Object>> items = new ArrayList<>();
        for (Map<String, Object> r : rawRows) {
            String uid = String.valueOf(r.get("id"));
            String phone = r.get("phone_number") != null ? String.valueOf(r.get("phone_number")) : null;
            boolean suspended = Boolean.TRUE.equals(r.get("is_suspended"));

            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", uid);
            row.put("name", r.get("full_name"));
            row.put("email", r.get("email"));
            row.put("phone", phone != null ? phone : "Not provided");
            row.put("maskedPhone", maskPhone(phone));
            row.put("role", r.get("role"));
            row.put("isVerified", Boolean.TRUE.equals(r.get("is_verified")));
            row.put("walletBalance", r.get("wallet_balance") != null ? r.get("wallet_balance") : BigDecimal.ZERO);
            row.put("joined", toLocalDateTime(r.get("created_at")));
            row.put("bookingsCount", bookingCounts.getOrDefault(uid, 0L));
            row.put("rating", avgRatings.get(uid));
            row.put("status", suspended ? "Suspended" : "Active");
            row.put("suspensionReason", r.get("suspension_reason"));
            row.put("failedCheckinAttempts", r.get("failed_attempts"));
            items.add(row);
        }

        return new PagedResult(items, pagination, null);
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 3. Chargers Registry (Paginated)
    // ──────────────────────────────────────────────────────────────────────────

    public PagedResult findChargersPaged(String statusFilter, String connectorFilter, String powerFilter, String search, int page, int limit) {
        int safeLimit = clampLimit(limit);
        String like = toLikePattern(search);
        StringBuilder where = new StringBuilder(" WHERE 1=1 ");
        MapSqlParameterSource params = new MapSqlParameterSource();

        if (StringUtils.hasText(statusFilter) && !"ALL".equalsIgnoreCase(statusFilter)) {
            where.append(" AND UPPER(c.status::text) = :status ");
            params.addValue("status", statusFilter.trim().toUpperCase());
        }
        if (StringUtils.hasText(connectorFilter) && !"ALL".equalsIgnoreCase(connectorFilter)) {
            where.append(" AND UPPER(c.\"connectorType\"::text) = :connector ");
            params.addValue("connector", connectorFilter.trim().toUpperCase());
        }
        if (StringUtils.hasText(powerFilter) && !"ALL".equalsIgnoreCase(powerFilter)) {
            switch (powerFilter.trim().toUpperCase()) {
                case "SLOW" -> where.append(" AND c.\"powerOutputKw\" <= 7.4 ");
                case "FAST" -> where.append(" AND c.\"powerOutputKw\" > 7.4 AND c.\"powerOutputKw\" <= 22.0 ");
                case "DC" -> where.append(" AND c.\"powerOutputKw\" > 22.0 ");
            }
        }
        if (like != null) {
            where.append(" AND (LOWER(c.title) LIKE :q OR LOWER(c.address) LIKE :q OR LOWER(COALESCE(h.\"fullName\", '')) LIKE :q OR LOWER(c.id) LIKE :q) ");
            params.addValue("q", like);
        }

        Long totalObj = jdbc.queryForObject(
                "SELECT COUNT(*) FROM chargers c LEFT JOIN users h ON h.id = c.\"hostId\" " + where,
                params, Long.class
        );
        long total = totalObj != null ? totalObj : 0L;
        PaginationMeta pagination = PaginationMeta.of(page, safeLimit, total);

        if (total == 0) {
            return new PagedResult(List.of(), pagination, null);
        }

        params.addValue("limit", pagination.getLimit());
        params.addValue("offset", (pagination.getCurrentPage() - 1) * pagination.getLimit());

        String sql = "SELECT c.id, c.title, c.address, c.latitude, c.longitude, c.\"connectorType\"::text AS connector, " +
                "c.\"powerOutputKw\" AS power_kw, c.\"pricingModel\"::text AS pricing_model, c.\"pricePerKwh\" AS price_per_kwh, " +
                "c.\"pricePerHour\" AS price_per_hour, c.status::text AS status, c.\"createdAt\" AS created_at, " +
                "h.id AS host_id, h.\"fullName\" AS host_name, h.email AS host_email, h.\"isVerified\" AS host_verified " +
                "FROM chargers c LEFT JOIN users h ON h.id = c.\"hostId\" " +
                where +
                " ORDER BY c.\"createdAt\" DESC NULLS LAST, c.id ASC " +
                " LIMIT :limit OFFSET :offset";

        List<Map<String, Object>> rawRows = jdbc.queryForList(sql, params);
        List<String> chargerIds = rawRows.stream().map(r -> String.valueOf(r.get("id"))).toList();
        List<String> hostIds = rawRows.stream().map(r -> r.get("host_id")).filter(Objects::nonNull).map(String::valueOf).distinct().toList();

        Map<String, Long> bookingCounts = new HashMap<>();
        if (!chargerIds.isEmpty()) {
            List<Map<String, Object>> bCounts = jdbc.queryForList(
                    "SELECT \"chargerId\" AS cid, COUNT(*) AS cnt FROM bookings WHERE \"chargerId\" IN (:cids) GROUP BY \"chargerId\"",
                    new MapSqlParameterSource("cids", chargerIds)
            );
            for (Map<String, Object> m : bCounts) {
                bookingCounts.put(String.valueOf(m.get("cid")), ((Number) m.get("cnt")).longValue());
            }
        }

        Map<String, Double> hostRatings = new HashMap<>();
        if (!hostIds.isEmpty()) {
            List<Map<String, Object>> rRows = jdbc.queryForList(
                    "SELECT \"revieweeId\" AS uid, AVG(rating) AS avg_rating FROM reviews WHERE \"revieweeId\" IN (:hids) GROUP BY \"revieweeId\"",
                    new MapSqlParameterSource("hids", hostIds)
            );
            for (Map<String, Object> m : rRows) {
                if (m.get("avg_rating") != null) {
                    double avg = ((Number) m.get("avg_rating")).doubleValue();
                    hostRatings.put(String.valueOf(m.get("uid")), Math.round(avg * 10.0) / 10.0);
                }
            }
        }

        List<Map<String, Object>> items = new ArrayList<>();
        for (Map<String, Object> r : rawRows) {
            String cid = String.valueOf(r.get("id"));
            String hid = r.get("host_id") != null ? String.valueOf(r.get("host_id")) : null;
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", cid);
            m.put("name", r.get("title"));
            m.put("address", r.get("address"));
            m.put("latitude", r.get("latitude"));
            m.put("longitude", r.get("longitude"));
            m.put("hostId", hid);
            m.put("hostName", r.get("host_name") != null ? r.get("host_name") : "Host");
            m.put("hostEmail", r.get("host_email") != null ? r.get("host_email") : "");
            m.put("hostVerified", Boolean.TRUE.equals(r.get("host_verified")));
            m.put("connector", r.get("connector") != null ? r.get("connector") : "TYPE_2");
            m.put("powerKw", r.get("power_kw") != null ? r.get("power_kw") : 7.4);
            m.put("pricingModel", r.get("pricing_model") != null ? r.get("pricing_model") : "PER_KWH");
            m.put("pricePerKwh", r.get("price_per_kwh"));
            m.put("pricePerHour", r.get("price_per_hour"));
            m.put("status", r.get("status") != null ? r.get("status") : "AVAILABLE");
            m.put("bookingsCount", bookingCounts.getOrDefault(cid, 0L));
            m.put("rating", hid != null ? hostRatings.get(hid) : null);
            m.put("createdAt", toLocalDateTime(r.get("created_at")));
            items.add(m);
        }

        return new PagedResult(items, pagination, null);
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 4. Bookings Ledger (Paginated)
    // ──────────────────────────────────────────────────────────────────────────

    public PagedResult findBookingsPaged(String statusFilter, String search, int page, int limit) {
        int safeLimit = clampLimit(limit);
        String like = toLikePattern(search);
        StringBuilder where = new StringBuilder(" WHERE 1=1 ");
        MapSqlParameterSource params = new MapSqlParameterSource();

        if (StringUtils.hasText(statusFilter) && !"ALL".equalsIgnoreCase(statusFilter)) {
            if ("DISPUTED".equalsIgnoreCase(statusFilter)) {
                where.append(" AND EXISTS (SELECT 1 FROM admin_disputes ad WHERE ad.booking_id = b.id AND UPPER(ad.status) <> 'RESOLVED') ");
            } else {
                where.append(" AND UPPER(b.status::text) = :status ");
                params.addValue("status", statusFilter.trim().toUpperCase());
            }
        }
        if (like != null) {
            where.append(" AND (LOWER(b.id) LIKE :q OR LOWER(COALESCE(d.\"fullName\", '')) LIKE :q OR LOWER(COALESCE(c.title, '')) LIKE :q OR LOWER(COALESCE(h.\"fullName\", '')) LIKE :q) ");
            params.addValue("q", like);
        }

        String joins = " FROM bookings b " +
                "LEFT JOIN users d ON d.id = b.\"driverId\" " +
                "LEFT JOIN chargers c ON c.id = b.\"chargerId\" " +
                "LEFT JOIN users h ON h.id = c.\"hostId\" " +
                "LEFT JOIN charging_sessions cs ON cs.\"bookingId\" = b.id ";

        Long totalObj = jdbc.queryForObject("SELECT COUNT(*) " + joins + where, params, Long.class);
        long total = totalObj != null ? totalObj : 0L;
        PaginationMeta pagination = PaginationMeta.of(page, safeLimit, total);

        if (total == 0) {
            return new PagedResult(List.of(), pagination, null);
        }

        params.addValue("limit", pagination.getLimit());
        params.addValue("offset", (pagination.getCurrentPage() - 1) * pagination.getLimit());

        String sql = "SELECT b.id, b.\"driverId\" AS driver_id, d.\"fullName\" AS driver_name, d.email AS driver_email, " +
                "b.\"chargerId\" AS charger_id, c.title AS charger_name, c.address AS charger_address, " +
                "c.\"hostId\" AS host_id, h.\"fullName\" AS host_name, " +
                "b.\"startTime\" AS start_time, b.\"endTime\" AS end_time, b.status::text AS status, " +
                "b.\"estimatedCost\" AS estimated_cost, b.\"finalCost\" AS final_cost, b.\"isCheckedIn\" AS is_checked_in, b.\"createdAt\" AS created_at, " +
                "COALESCE(cs.\"energyDeliveredKwh\", 0.0) AS energy_delivered_kwh, cs.\"sessionStatus\"::text AS session_status, " +
                "EXISTS (SELECT 1 FROM admin_disputes ad WHERE ad.booking_id = b.id AND UPPER(ad.status) <> 'RESOLVED') AS is_disputed " +
                joins + where +
                " ORDER BY b.\"startTime\" DESC NULLS LAST, b.id ASC " +
                " LIMIT :limit OFFSET :offset";

        List<Map<String, Object>> rawRows = jdbc.queryForList(sql, params);
        List<Map<String, Object>> items = new ArrayList<>();
        for (Map<String, Object> r : rawRows) {
            BigDecimal finalCost = (BigDecimal) r.get("final_cost");
            BigDecimal estCost = (BigDecimal) r.get("estimated_cost");
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", r.get("id"));
            m.put("driverId", r.get("driver_id"));
            m.put("driverName", r.get("driver_name") != null ? r.get("driver_name") : "Driver");
            m.put("driverEmail", r.get("driver_email") != null ? r.get("driver_email") : "");
            m.put("chargerId", r.get("charger_id"));
            m.put("chargerName", r.get("charger_name") != null ? r.get("charger_name") : "Station");
            m.put("chargerAddress", r.get("charger_address") != null ? r.get("charger_address") : "");
            m.put("hostId", r.get("host_id"));
            m.put("hostName", r.get("host_name") != null ? r.get("host_name") : "Host");
            m.put("startTime", toLocalDateTime(r.get("start_time")));
            m.put("endTime", toLocalDateTime(r.get("end_time")));
            m.put("status", r.get("status") != null ? r.get("status") : "CONFIRMED");
            m.put("estimatedCost", estCost);
            m.put("finalCost", finalCost);
            m.put("amount", finalCost != null ? finalCost : estCost);
            m.put("isCheckedIn", Boolean.TRUE.equals(r.get("is_checked_in")));
            m.put("energyDeliveredKwh", r.get("energy_delivered_kwh"));
            m.put("sessionStatus", r.get("session_status"));
            m.put("isDisputed", Boolean.TRUE.equals(r.get("is_disputed")));
            m.put("createdAt", toLocalDateTime(r.get("created_at")));
            items.add(m);
        }

        return new PagedResult(items, pagination, null);
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 5. Disputes Board (Paginated)
    // ──────────────────────────────────────────────────────────────────────────

    public PagedResult findDisputesPaged(String categoryFilter, String statusFilter, String search, int page, int limit) {
        int safeLimit = clampLimit(limit);
        String like = toLikePattern(search);
        StringBuilder where = new StringBuilder(" WHERE 1=1 ");
        MapSqlParameterSource params = new MapSqlParameterSource();

        if (StringUtils.hasText(categoryFilter) && !"ALL".equalsIgnoreCase(categoryFilter)) {
            where.append(" AND LOWER(category) = LOWER(:category) ");
            params.addValue("category", categoryFilter.trim());
        }
        if (StringUtils.hasText(statusFilter) && !"ALL".equalsIgnoreCase(statusFilter)) {
            where.append(" AND UPPER(status) = :status ");
            params.addValue("status", statusFilter.trim().toUpperCase());
        }
        if (like != null) {
            where.append(" AND (LOWER(id) LIKE :q OR LOWER(booking_id) LIKE :q OR LOWER(title) LIKE :q OR LOWER(COALESCE(driver_name, '')) LIKE :q OR LOWER(COALESCE(host_name, '')) LIKE :q) ");
            params.addValue("q", like);
        }

        // Column counts for category filter
        MapSqlParameterSource colParams = new MapSqlParameterSource();
        StringBuilder colWhere = new StringBuilder(" WHERE 1=1 ");
        if (StringUtils.hasText(categoryFilter) && !"ALL".equalsIgnoreCase(categoryFilter)) {
            colWhere.append(" AND LOWER(category) = LOWER(:category) ");
            colParams.addValue("category", categoryFilter.trim());
        }
        List<Map<String, Object>> colCounts = jdbc.queryForList(
                "SELECT UPPER(status) AS st, COUNT(*) AS cnt FROM admin_disputes " + colWhere + " GROUP BY UPPER(status)",
                colParams
        );
        long openCount = 0, underReviewCount = 0, resolvedCount = 0;
        for (Map<String, Object> c : colCounts) {
            String st = String.valueOf(c.get("st"));
            long cnt = ((Number) c.get("cnt")).longValue();
            if ("OPEN".equals(st)) openCount = cnt;
            else if ("UNDER_REVIEW".equals(st)) underReviewCount = cnt;
            else if ("RESOLVED".equals(st)) resolvedCount = cnt;
        }

        Long totalObj = jdbc.queryForObject("SELECT COUNT(*) FROM admin_disputes " + where, params, Long.class);
        long total = totalObj != null ? totalObj : 0L;
        PaginationMeta pagination = PaginationMeta.of(page, safeLimit, total);

        Map<String, Object> meta = Map.of(
                "counts", Map.of(
                        "OPEN", openCount,
                        "UNDER_REVIEW", underReviewCount,
                        "RESOLVED", resolvedCount,
                        "ALL", openCount + underReviewCount + resolvedCount
                )
        );

        if (total == 0) {
            return new PagedResult(List.of(), pagination, meta);
        }

        params.addValue("limit", pagination.getLimit());
        params.addValue("offset", (pagination.getCurrentPage() - 1) * pagination.getLimit());

        List<Map<String, Object>> rawRows = jdbc.queryForList(
                "SELECT * FROM admin_disputes " + where + " ORDER BY opened_at DESC, id ASC LIMIT :limit OFFSET :offset",
                params
        );

        LocalDateTime now = LocalDateTime.now();
        List<Map<String, Object>> items = new ArrayList<>();
        for (Map<String, Object> r : rawRows) {
            LocalDateTime openedAt = toLocalDateTime(r.get("opened_at"));
            long hoursOpen = openedAt != null ? Math.max(0, ChronoUnit.HOURS.between(openedAt, now)) : 0L;
            String st = String.valueOf(r.get("status"));
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", r.get("id"));
            m.put("bookingId", r.get("booking_id"));
            m.put("category", r.get("category"));
            m.put("title", r.get("title"));
            m.put("description", r.get("description"));
            m.put("driverId", r.get("driver_id"));
            m.put("driverName", r.get("driver_name"));
            m.put("hostId", r.get("host_id"));
            m.put("hostName", r.get("host_name"));
            m.put("chargerTitle", r.get("charger_title"));
            m.put("amountInDispute", r.get("amount_in_dispute"));
            m.put("status", st);
            m.put("resolutionOutcome", r.get("resolution_outcome"));
            m.put("driverRefundAmount", r.get("driver_refund_amount"));
            m.put("hostPayoutAmount", r.get("host_payout_amount"));
            m.put("resolutionNotes", r.get("resolution_notes"));
            m.put("openedAt", openedAt);
            m.put("resolvedAt", toLocalDateTime(r.get("resolved_at")));
            m.put("waitingHours", hoursOpen);
            m.put("isOverdue", !"RESOLVED".equalsIgnoreCase(st) && hoursOpen >= 48);
            items.add(m);
        }

        return new PagedResult(items, pagination, meta);
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 6. Payments & Settlements (Paginated per Tab)
    // ──────────────────────────────────────────────────────────────────────────

    public PagedResult findPaymentsPaged(String tab, double commissionPct, int page, int limit) {
        int safeLimit = clampLimit(limit);
        String activeTab = StringUtils.hasText(tab) ? tab.trim().toLowerCase() : "transactions";

        Map<String, Object> payStats = jdbc.queryForMap(
                "SELECT COUNT(*) AS total_tx, " +
                "COALESCE(SUM(CASE WHEN \"paymentStatus\"::text = 'CAPTURED' THEN amount ELSE 0 END), 0) AS total_captured, " +
                "COUNT(*) FILTER (WHERE \"paymentStatus\"::text = 'FAILED') AS failed_count " +
                "FROM payments",
                new MapSqlParameterSource()
        );
        Long payoutsTotalObj = jdbc.queryForObject(
                "SELECT COUNT(DISTINCT h.id) FROM payments p " +
                "JOIN charging_sessions cs ON cs.id = p.\"sessionId\" " +
                "JOIN bookings b ON b.id = cs.\"bookingId\" " +
                "JOIN chargers c ON c.id = b.\"chargerId\" " +
                "JOIN users h ON h.id = c.\"hostId\" " +
                "WHERE p.\"paymentStatus\"::text IN ('CAPTURED', 'AUTHORIZED')",
                new MapSqlParameterSource(), Long.class
        );
        Long refundsTotalObj = jdbc.queryForObject(
                "SELECT COUNT(*) FROM admin_audit_logs WHERE action = 'REFUND_ISSUED'",
                new MapSqlParameterSource(), Long.class
        );

        long txTotal = ((Number) payStats.get("total_tx")).longValue();
        long payoutsTotal = payoutsTotalObj != null ? payoutsTotalObj : 0L;
        long refundsTotal = refundsTotalObj != null ? refundsTotalObj : 0L;

        Map<String, Object> meta = new LinkedHashMap<>();
        meta.put("summary", Map.of(
                "totalCaptured", payStats.get("total_captured"),
                "totalTransactions", txTotal,
                "failedCount", ((Number) payStats.get("failed_count")).longValue(),
                "commissionPct", commissionPct
        ));
        meta.put("tabCounts", Map.of(
                "transactions", txTotal,
                "payouts", payoutsTotal,
                "refunds", refundsTotal
        ));

        if ("payouts".equals(activeTab)) {
            PaginationMeta pagination = PaginationMeta.of(page, safeLimit, payoutsTotal);
            if (payoutsTotal == 0) return new PagedResult(List.of(), pagination, meta);

            MapSqlParameterSource params = new MapSqlParameterSource()
                    .addValue("limit", pagination.getLimit())
                    .addValue("offset", (pagination.getCurrentPage() - 1) * pagination.getLimit());

            List<Map<String, Object>> rows = jdbc.queryForList(
                    "SELECT h.id AS host_id, h.\"fullName\" AS host_name, h.email AS host_email, " +
                    "COALESCE(h.\"walletBalance\", 0) AS wallet_balance, " +
                    "COUNT(*) AS sessions_count, COALESCE(SUM(p.amount), 0) AS gross_amount " +
                    "FROM payments p " +
                    "JOIN charging_sessions cs ON cs.id = p.\"sessionId\" " +
                    "JOIN bookings b ON b.id = cs.\"bookingId\" " +
                    "JOIN chargers c ON c.id = b.\"chargerId\" " +
                    "JOIN users h ON h.id = c.\"hostId\" " +
                    "WHERE p.\"paymentStatus\"::text IN ('CAPTURED', 'AUTHORIZED') " +
                    "GROUP BY h.id, h.\"fullName\", h.email, h.\"walletBalance\" " +
                    "ORDER BY gross_amount DESC, h.id ASC LIMIT :limit OFFSET :offset",
                    params
            );
            List<Map<String, Object>> items = new ArrayList<>();
            for (Map<String, Object> r : rows) {
                BigDecimal gross = (BigDecimal) r.get("gross_amount");
                BigDecimal net = gross.multiply(BigDecimal.valueOf(1.0 - commissionPct / 100.0)).setScale(2, RoundingMode.HALF_UP);
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("hostId", r.get("host_id"));
                m.put("hostName", r.get("host_name"));
                m.put("hostEmail", r.get("host_email"));
                m.put("sessionsCount", ((Number) r.get("sessions_count")).intValue());
                m.put("grossAmount", gross);
                m.put("netPayout", net);
                m.put("walletBalance", r.get("wallet_balance"));
                items.add(m);
            }
            return new PagedResult(items, pagination, meta);
        }

        if ("refunds".equals(activeTab)) {
            PaginationMeta pagination = PaginationMeta.of(page, safeLimit, refundsTotal);
            if (refundsTotal == 0) return new PagedResult(List.of(), pagination, meta);

            MapSqlParameterSource params = new MapSqlParameterSource()
                    .addValue("limit", pagination.getLimit())
                    .addValue("offset", (pagination.getCurrentPage() - 1) * pagination.getLimit());
            List<Map<String, Object>> rows = jdbc.queryForList(
                    "SELECT id, admin_id, admin_name, action, target_entity, target_type, reason, before_val, after_val, created_at " +
                    "FROM admin_audit_logs WHERE action = 'REFUND_ISSUED' " +
                    "ORDER BY created_at DESC, id ASC LIMIT :limit OFFSET :offset",
                    params
            );
            return new PagedResult(mapAuditRows(rows), pagination, meta);
        }

        // Default tab: transactions
        PaginationMeta pagination = PaginationMeta.of(page, safeLimit, txTotal);
        if (txTotal == 0) return new PagedResult(List.of(), pagination, meta);

        MapSqlParameterSource params = new MapSqlParameterSource()
                .addValue("limit", pagination.getLimit())
                .addValue("offset", (pagination.getCurrentPage() - 1) * pagination.getLimit());

        List<Map<String, Object>> rows = jdbc.queryForList(
                "SELECT p.id, b.id AS booking_id, cs.id AS session_id, d.\"fullName\" AS driver_name, " +
                "h.\"fullName\" AS host_name, c.title AS charger_title, p.amount, p.currency, " +
                "p.\"paymentMethod\"::text AS method, p.\"paymentStatus\"::text AS status, " +
                "p.\"razorpayOrderId\" AS razorpay_order_id, p.\"razorpayPaymentId\" AS razorpay_payment_id, " +
                "p.\"createdAt\" AS created_at, p.\"completedAt\" AS completed_at " +
                "FROM payments p " +
                "LEFT JOIN charging_sessions cs ON cs.id = p.\"sessionId\" " +
                "LEFT JOIN bookings b ON b.id = cs.\"bookingId\" " +
                "LEFT JOIN users d ON d.id = b.\"driverId\" " +
                "LEFT JOIN chargers c ON c.id = b.\"chargerId\" " +
                "LEFT JOIN users h ON h.id = c.\"hostId\" " +
                "ORDER BY p.\"createdAt\" DESC NULLS LAST, p.id ASC LIMIT :limit OFFSET :offset",
                params
        );
        List<Map<String, Object>> items = new ArrayList<>();
        for (Map<String, Object> r : rows) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", r.get("id"));
            m.put("bookingId", r.get("booking_id"));
            m.put("sessionId", r.get("session_id"));
            m.put("driverName", r.get("driver_name") != null ? r.get("driver_name") : "Driver");
            m.put("hostName", r.get("host_name") != null ? r.get("host_name") : "Host");
            m.put("chargerTitle", r.get("charger_title") != null ? r.get("charger_title") : "Station");
            m.put("amount", r.get("amount"));
            m.put("currency", r.get("currency"));
            m.put("method", r.get("method") != null ? r.get("method") : "UPI_QR");
            m.put("status", r.get("status") != null ? r.get("status") : "CREATED");
            m.put("razorpayOrderId", r.get("razorpay_order_id"));
            m.put("razorpayPaymentId", r.get("razorpay_payment_id"));
            m.put("createdAt", toLocalDateTime(r.get("created_at")));
            m.put("completedAt", toLocalDateTime(r.get("completed_at")));
            items.add(m);
        }
        return new PagedResult(items, pagination, meta);
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 7. Analytics Station Ranking (Paginated)
    // ──────────────────────────────────────────────────────────────────────────

    public PagedResult findStationUtilizationPaged(LocalDateTime cutoff, int page, int limit) {
        int safeLimit = clampLimit(limit);
        Long totalObj = jdbc.queryForObject("SELECT COUNT(*) FROM chargers", new MapSqlParameterSource(), Long.class);
        long total = totalObj != null ? totalObj : 0L;
        PaginationMeta pagination = PaginationMeta.of(page, safeLimit, total);

        if (total == 0) {
            return new PagedResult(List.of(), pagination, null);
        }

        MapSqlParameterSource params = new MapSqlParameterSource()
                .addValue("cutoff", Timestamp.valueOf(cutoff))
                .addValue("limit", pagination.getLimit())
                .addValue("offset", (pagination.getCurrentPage() - 1) * pagination.getLimit());

        String sql = "SELECT c.id AS charger_id, c.title, c.address, c.latitude, c.longitude, " +
                "c.\"powerOutputKw\" AS power_kw, c.status::text AS status, " +
                "COUNT(b.id) FILTER (WHERE b.\"createdAt\" IS NULL OR b.\"createdAt\" >= :cutoff) AS bookings_count " +
                "FROM chargers c LEFT JOIN bookings b ON b.\"chargerId\" = c.id " +
                "GROUP BY c.id, c.title, c.address, c.latitude, c.longitude, c.\"powerOutputKw\", c.status " +
                "ORDER BY bookings_count DESC, c.id ASC LIMIT :limit OFFSET :offset";

        List<Map<String, Object>> rows = jdbc.queryForList(sql, params);
        List<Map<String, Object>> items = new ArrayList<>();
        for (Map<String, Object> r : rows) {
            long cnt = ((Number) r.get("bookings_count")).longValue();
            String loadTier = cnt >= 5 ? "HIGH" : (cnt >= 2 ? "MODERATE" : "LOW");
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("chargerId", r.get("charger_id"));
            m.put("title", r.get("title"));
            m.put("address", r.get("address"));
            m.put("latitude", r.get("latitude"));
            m.put("longitude", r.get("longitude"));
            m.put("powerOutputKw", r.get("power_kw"));
            m.put("bookingsCount", cnt);
            m.put("status", r.get("status") != null ? r.get("status") : "AVAILABLE");
            m.put("loadTier", loadTier);
            items.add(m);
        }
        return new PagedResult(items, pagination, null);
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 8. Audit Trail (Paginated)
    // ──────────────────────────────────────────────────────────────────────────

    public PagedResult findAuditLogsPaged(String actionFilter, String search, int page, int limit) {
        int safeLimit = clampLimit(limit);
        String like = toLikePattern(search);
        StringBuilder where = new StringBuilder(" WHERE 1=1 ");
        MapSqlParameterSource params = new MapSqlParameterSource();

        if (StringUtils.hasText(actionFilter) && !"ALL".equalsIgnoreCase(actionFilter)) {
            where.append(" AND action = :action ");
            params.addValue("action", actionFilter.trim());
        }
        if (like != null) {
            where.append(" AND (LOWER(id) LIKE :q OR LOWER(admin_name) LIKE :q OR LOWER(target_entity) LIKE :q OR LOWER(COALESCE(reason, '')) LIKE :q) ");
            params.addValue("q", like);
        }

        List<String> availableActions = jdbc.queryForList(
                "SELECT DISTINCT action FROM admin_audit_logs ORDER BY action ASC",
                new MapSqlParameterSource(), String.class
        );

        Long totalObj = jdbc.queryForObject("SELECT COUNT(*) FROM admin_audit_logs " + where, params, Long.class);
        long total = totalObj != null ? totalObj : 0L;
        PaginationMeta pagination = PaginationMeta.of(page, safeLimit, total);

        Map<String, Object> meta = Map.of("actions", availableActions);
        if (total == 0) {
            return new PagedResult(List.of(), pagination, meta);
        }

        params.addValue("limit", pagination.getLimit());
        params.addValue("offset", (pagination.getCurrentPage() - 1) * pagination.getLimit());

        List<Map<String, Object>> rows = jdbc.queryForList(
                "SELECT id, admin_id, admin_name, action, target_entity, target_type, reason, before_val, after_val, created_at " +
                "FROM admin_audit_logs " + where + " ORDER BY created_at DESC, id ASC LIMIT :limit OFFSET :offset",
                params
        );
        return new PagedResult(mapAuditRows(rows), pagination, meta);
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 9. SQL-Aggregated Overview, Analytics & Targeted Detail Lookups
    // ──────────────────────────────────────────────────────────────────────────

    public Map<String, Object> computeOverviewMetrics(String period, LocalDateTime cutoff, double commissionPct) {
        MapSqlParameterSource cutoffParams = new MapSqlParameterSource("cutoff", Timestamp.valueOf(cutoff));

        Map<String, Object> userStats = jdbc.queryForMap(
                "SELECT COUNT(*) FILTER (WHERE role::text <> 'FLEET_DISPATCHER') AS total_users, " +
                "COUNT(*) FILTER (WHERE role::text IN ('DRIVER', 'HOST')) AS active_drivers_hosts, " +
                "COUNT(*) FILTER (WHERE role::text = 'HOST' AND \"isVerified\" = true) AS verified_hosts " +
                "FROM users",
                new MapSqlParameterSource()
        );

        Map<String, Object> chargerStats = jdbc.queryForMap(
                "SELECT COUNT(*) AS total_chargers, " +
                "COUNT(*) FILTER (WHERE status::text IN ('AVAILABLE', 'BUSY')) AS online_chargers " +
                "FROM chargers",
                new MapSqlParameterSource()
        );

        Map<String, Object> bookingStats = jdbc.queryForMap(
                "SELECT COUNT(*) FILTER (WHERE \"createdAt\" IS NULL OR \"createdAt\" >= :cutoff) AS total_bookings, " +
                "COUNT(*) FILTER (WHERE (\"createdAt\" IS NULL OR \"createdAt\" >= :cutoff) AND status::text = 'COMPLETED') AS completed_bookings, " +
                "COUNT(*) FILTER (WHERE (\"createdAt\" IS NULL OR \"createdAt\" >= :cutoff) AND status::text = 'CANCELLED') AS cancelled_bookings, " +
                "COALESCE(SUM(CASE WHEN (\"createdAt\" IS NULL OR \"createdAt\" >= :cutoff) AND status::text = 'COMPLETED' " +
                "THEN COALESCE(\"finalCost\", \"estimatedCost\", 0) ELSE 0 END), 0) AS completed_booking_gmv " +
                "FROM bookings",
                cutoffParams
        );

        Double energyObj = jdbc.queryForObject(
                "SELECT COALESCE(SUM(COALESCE(\"energyDeliveredKwh\", 0.0)), 0.0) " +
                "FROM charging_sessions WHERE \"actualStartTime\" IS NULL OR \"actualStartTime\" >= :cutoff",
                cutoffParams, Double.class
        );
        double totalKwh = energyObj != null ? energyObj : 0.0;

        Map<String, Object> paymentStats = jdbc.queryForMap(
                "SELECT COALESCE(SUM(CASE WHEN \"paymentStatus\"::text IN ('CAPTURED', 'AUTHORIZED') " +
                "AND (\"createdAt\" IS NULL OR \"createdAt\" >= :cutoff) THEN amount ELSE 0 END), 0) AS payment_gmv, " +
                "COUNT(*) FILTER (WHERE \"paymentStatus\"::text = 'FAILED') AS failed_payments " +
                "FROM payments",
                cutoffParams
        );

        Double co2Obj = jdbc.queryForObject(
                "SELECT COALESCE(SUM(COALESCE(\"co2SavedKg\", 0.0)), 0.0) FROM green_impact_metrics",
                new MapSqlParameterSource(), Double.class
        );
        double co2SavedKg = co2Obj != null ? co2Obj : 0.0;
        if (co2SavedKg == 0.0 && totalKwh > 0) {
            co2SavedKg = Math.round(totalKwh * 0.71 * 10.0) / 10.0;
        }

        String effStatus = "UPPER(COALESCE(NULLIF(hv.status, ''), 'PENDING'))";
        Map<String, Object> verifStats = jdbc.queryForMap(
                "SELECT COUNT(*) FILTER (WHERE " + effStatus + " IN ('PENDING', 'INFO_REQUESTED')) AS pending_verifs, " +
                "COUNT(*) FILTER (WHERE " + effStatus + " IN ('PENDING', 'INFO_REQUESTED') " +
                "AND COALESCE(hv.submitted_at, u.\"createdAt\", CURRENT_TIMESTAMP) <= CURRENT_TIMESTAMP - INTERVAL '48 hours') AS overdue_verifs " +
                "FROM users u JOIN host_verifications hv ON hv.user_id = u.id WHERE u.role::text = 'HOST'",
                new MapSqlParameterSource()
        );

        Map<String, Object> disputeStats = jdbc.queryForMap(
                "SELECT COUNT(*) FILTER (WHERE UPPER(status) <> 'RESOLVED') AS open_disputes, " +
                "COUNT(*) FILTER (WHERE UPPER(status) <> 'RESOLVED' AND opened_at <= CURRENT_TIMESTAMP - INTERVAL '48 hours') AS overdue_disputes " +
                "FROM admin_disputes",
                new MapSqlParameterSource()
        );

        // Last 7 days daily series grouped in SQL
        LocalDate startDay = LocalDate.now().minusDays(6);
        List<Map<String, Object>> seriesRows = jdbc.queryForList(
                "SELECT DATE(\"startTime\") AS day_date, " +
                "COUNT(*) FILTER (WHERE status::text IN ('COMPLETED', 'CONFIRMED', 'IN_PROGRESS')) AS completed, " +
                "COUNT(*) FILTER (WHERE status::text = 'CANCELLED') AS cancelled " +
                "FROM bookings WHERE \"startTime\" >= :startDay GROUP BY DATE(\"startTime\")",
                new MapSqlParameterSource("startDay", Timestamp.valueOf(startDay.atStartOfDay()))
        );
        Map<LocalDate, Map<String, Object>> byDate = new HashMap<>();
        for (Map<String, Object> sr : seriesRows) {
            Object rawDate = sr.get("day_date");
            LocalDate d = rawDate instanceof Date sd ? sd.toLocalDate() : LocalDate.parse(String.valueOf(rawDate));
            byDate.put(d, sr);
        }
        DateTimeFormatter dayFmt = DateTimeFormatter.ofPattern("MMM dd");
        List<Map<String, Object>> dailySeries = new ArrayList<>();
        for (int i = 6; i >= 0; i--) {
            LocalDate date = LocalDate.now().minusDays(i);
            Map<String, Object> row = byDate.get(date);
            Map<String, Object> pt = new LinkedHashMap<>();
            pt.put("day", date.format(dayFmt));
            pt.put("completed", row != null ? ((Number) row.get("completed")).longValue() : 0L);
            pt.put("cancelled", row != null ? ((Number) row.get("cancelled")).longValue() : 0L);
            dailySeries.add(pt);
        }

        // Map chargers (bounded projection instead of full JPA entity graph)
        List<Map<String, Object>> mapChargers = jdbc.queryForList(
                "SELECT id, title, address, latitude, longitude, " +
                "COALESCE(status::text, 'AVAILABLE') AS status, \"powerOutputKw\" AS \"powerOutputKw\", " +
                "COALESCE(\"connectorType\"::text, 'TYPE_2') AS \"connectorType\" " +
                "FROM chargers ORDER BY \"createdAt\" DESC NULLS LAST LIMIT 200",
                new MapSqlParameterSource()
        );

        List<Map<String, Object>> recentAudits = mapAuditRows(jdbc.queryForList(
                "SELECT id, admin_id, admin_name, action, target_entity, target_type, reason, before_val, after_val, created_at " +
                "FROM admin_audit_logs ORDER BY created_at DESC, id ASC LIMIT 6",
                new MapSqlParameterSource()
        ));

        long completedBookings = ((Number) bookingStats.get("completed_bookings")).longValue();
        long cancelledBookings = ((Number) bookingStats.get("cancelled_bookings")).longValue();
        long periodBookingsCount = ((Number) bookingStats.get("total_bookings")).longValue();
        double fulfillmentRate = periodBookingsCount == 0
                ? 100.0
                : Math.round(((double) completedBookings / Math.max(1, completedBookings + cancelledBookings)) * 1000.0) / 10.0;

        BigDecimal gmv = (BigDecimal) paymentStats.get("payment_gmv");
        if (gmv == null || gmv.compareTo(BigDecimal.ZERO) == 0) {
            gmv = (BigDecimal) bookingStats.get("completed_booking_gmv");
        }
        if (gmv == null) gmv = BigDecimal.ZERO;
        BigDecimal platformFee = gmv.multiply(BigDecimal.valueOf(commissionPct / 100.0)).setScale(2, RoundingMode.HALF_UP);

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("period", period);
        res.put("activeDriversAndHosts", ((Number) userStats.get("active_drivers_hosts")).longValue());
        res.put("totalUsers", ((Number) userStats.get("total_users")).longValue());
        res.put("verifiedHosts", ((Number) userStats.get("verified_hosts")).longValue());
        res.put("totalChargers", ((Number) chargerStats.get("total_chargers")).longValue());
        res.put("onlineChargers", ((Number) chargerStats.get("online_chargers")).longValue());
        res.put("completedBookings", completedBookings);
        res.put("totalBookings", periodBookingsCount);
        res.put("fulfillmentRate", fulfillmentRate);
        res.put("energyDispensedKwh", Math.round(totalKwh * 100.0) / 100.0);
        res.put("grossPlatformValue", gmv);
        res.put("platformFee", platformFee);
        res.put("commissionPct", commissionPct);
        res.put("co2SavedKg", Math.round(co2SavedKg * 10.0) / 10.0);
        res.put("queues", Map.of(
                "pendingVerifications", ((Number) verifStats.get("pending_verifs")).longValue(),
                "overdueVerifications", ((Number) verifStats.get("overdue_verifs")).longValue(),
                "openDisputes", ((Number) disputeStats.get("open_disputes")).longValue(),
                "overdueDisputes", ((Number) disputeStats.get("overdue_disputes")).longValue(),
                "failedPayments", ((Number) paymentStats.get("failed_payments")).longValue()
        ));
        res.put("dailySeries", dailySeries);
        res.put("mapChargers", mapChargers);
        res.put("recentAudits", recentAudits);
        return res;
    }

    public Map<String, Object> computeAnalyticsSummary(String range, LocalDateTime cutoff, double commissionPct) {
        MapSqlParameterSource cutoffParams = new MapSqlParameterSource("cutoff", Timestamp.valueOf(cutoff));

        Map<String, Object> chargerStats = jdbc.queryForMap(
                "SELECT COUNT(*) AS total_chargers, " +
                "COUNT(*) FILTER (WHERE status::text <> 'OFFLINE') AS active_chargers " +
                "FROM chargers",
                new MapSqlParameterSource()
        );

        Map<String, Object> bookingStats = jdbc.queryForMap(
                "SELECT COUNT(*) FILTER (WHERE \"createdAt\" IS NULL OR \"createdAt\" >= :cutoff) AS total_bookings, " +
                "COALESCE(SUM(CASE WHEN (\"createdAt\" IS NULL OR \"createdAt\" >= :cutoff) AND status::text = 'COMPLETED' " +
                "THEN COALESCE(\"finalCost\", \"estimatedCost\", 0) ELSE 0 END), 0) AS completed_booking_gmv " +
                "FROM bookings",
                cutoffParams
        );

        BigDecimal paymentGmv = jdbc.queryForObject(
                "SELECT COALESCE(SUM(amount), 0) FROM payments " +
                "WHERE \"paymentStatus\"::text IN ('CAPTURED', 'AUTHORIZED') AND (\"createdAt\" IS NULL OR \"createdAt\" >= :cutoff)",
                cutoffParams, BigDecimal.class
        );

        Double energyObj = jdbc.queryForObject(
                "SELECT COALESCE(SUM(COALESCE(\"energyDeliveredKwh\", 0.0)), 0.0) " +
                "FROM charging_sessions WHERE \"actualStartTime\" IS NULL OR \"actualStartTime\" >= :cutoff",
                cutoffParams, Double.class
        );
        double energyDelivered = energyObj != null ? energyObj : 0.0;

        BigDecimal gmv = (paymentGmv != null && paymentGmv.compareTo(BigDecimal.ZERO) > 0)
                ? paymentGmv
                : (BigDecimal) bookingStats.get("completed_booking_gmv");
        if (gmv == null) gmv = BigDecimal.ZERO;
        BigDecimal netCommission = gmv.multiply(BigDecimal.valueOf(commissionPct / 100.0)).setScale(2, RoundingMode.HALF_UP);

        long totalChargers = ((Number) chargerStats.get("total_chargers")).longValue();
        long activeChargers = ((Number) chargerStats.get("active_chargers")).longValue();
        long bookingsCount = ((Number) bookingStats.get("total_bookings")).longValue();
        double utilizationPct = totalChargers == 0
                ? 0.0
                : Math.min(100.0, Math.round(((double) bookingsCount / Math.max(1, totalChargers * 4)) * 1000.0) / 10.0);

        List<Map<String, Object>> bucketRows = jdbc.queryForList(
                "SELECT (EXTRACT(HOUR FROM \"startTime\")::int / 2) * 2 AS bucket, COUNT(*) AS cnt " +
                "FROM bookings WHERE (\"createdAt\" IS NULL OR \"createdAt\" >= :cutoff) AND \"startTime\" IS NOT NULL " +
                "GROUP BY bucket",
                cutoffParams
        );
        Map<Integer, Long> hourCounts = new HashMap<>();
        long maxHourCount = 1;
        for (Map<String, Object> br : bucketRows) {
            int b = ((Number) br.get("bucket")).intValue();
            long cnt = ((Number) br.get("cnt")).longValue();
            hourCounts.put(b, cnt);
            if (cnt > maxHourCount) maxHourCount = cnt;
        }
        int[] hours = {6, 8, 10, 12, 14, 16, 18, 20, 22};
        List<Map<String, Object>> hourlyLoad = new ArrayList<>();
        for (int h : hours) {
            long cnt = hourCounts.getOrDefault(h, 0L);
            int pct = (int) Math.round((cnt * 100.0) / maxHourCount);
            hourlyLoad.add(Map.of("hour", String.format("%02d:00", h), "count", cnt, "pct", pct));
        }

        List<Map<String, Object>> connRows = jdbc.queryForList(
                "SELECT COALESCE(\"connectorType\"::text, 'TYPE_2') AS connector, COUNT(*) AS cnt FROM chargers GROUP BY connector",
                new MapSqlParameterSource()
        );
        Map<String, Long> connectorCounts = new LinkedHashMap<>();
        for (Map<String, Object> cr : connRows) {
            connectorCounts.put(String.valueOf(cr.get("connector")), ((Number) cr.get("cnt")).longValue());
        }

        Map<String, Object> summaryMeta = new LinkedHashMap<>();
        summaryMeta.put("range", range);
        summaryMeta.put("gmv", gmv);
        summaryMeta.put("netCommission", netCommission);
        summaryMeta.put("commissionPct", commissionPct);
        summaryMeta.put("energyDeliveredKwh", Math.round(energyDelivered * 100.0) / 100.0);
        summaryMeta.put("co2SavedKg", Math.round(energyDelivered * 0.71 * 10.0) / 10.0);
        summaryMeta.put("networkUtilizationPct", utilizationPct);
        summaryMeta.put("activeChargers", activeChargers);
        summaryMeta.put("totalChargers", totalChargers);
        summaryMeta.put("hourlyLoad", hourlyLoad);
        summaryMeta.put("connectorCounts", connectorCounts);
        return summaryMeta;
    }

    public List<Map<String, Object>> findRecentAuditsMatching(List<String> tokens, int limit) {
        List<String> cleanTokens = tokens == null ? List.of() : tokens.stream()
                .filter(StringUtils::hasText)
                .map(String::trim)
                .distinct()
                .toList();
        if (cleanTokens.isEmpty()) return List.of();

        MapSqlParameterSource params = new MapSqlParameterSource("limit", limit);
        StringBuilder where = new StringBuilder(" WHERE (");
        for (int i = 0; i < cleanTokens.size(); i++) {
            if (i > 0) where.append(" OR ");
            String key = "t" + i;
            where.append("target_entity LIKE :").append(key);
            params.addValue(key, "%" + cleanTokens.get(i) + "%");
        }
        where.append(")");

        List<Map<String, Object>> rows = jdbc.queryForList(
                "SELECT id, admin_id, admin_name, action, target_entity, target_type, reason, before_val, after_val, created_at " +
                "FROM admin_audit_logs " + where + " ORDER BY created_at DESC, id ASC LIMIT :limit",
                params
        );
        return mapAuditRows(rows);
    }

    public List<Map<String, Object>> findUserRelatedBookings(String userId, int limit) {
        MapSqlParameterSource params = new MapSqlParameterSource()
                .addValue("uid", userId)
                .addValue("limit", limit);
        List<Map<String, Object>> rows = jdbc.queryForList(
                "SELECT b.id, c.title AS charger_name, b.\"startTime\" AS start_time, b.\"endTime\" AS end_time, " +
                "COALESCE(b.status::text, 'CONFIRMED') AS status, COALESCE(b.\"finalCost\", b.\"estimatedCost\") AS amount " +
                "FROM bookings b LEFT JOIN chargers c ON c.id = b.\"chargerId\" " +
                "WHERE b.\"driverId\" = :uid OR c.\"hostId\" = :uid " +
                "ORDER BY b.\"startTime\" DESC NULLS LAST LIMIT :limit",
                params
        );
        List<Map<String, Object>> items = new ArrayList<>();
        for (Map<String, Object> r : rows) {
            Map<String, Object> bm = new LinkedHashMap<>();
            bm.put("id", r.get("id"));
            bm.put("chargerName", r.get("charger_name") != null ? r.get("charger_name") : "Charger");
            bm.put("startTime", toLocalDateTime(r.get("start_time")));
            bm.put("endTime", toLocalDateTime(r.get("end_time")));
            bm.put("status", r.get("status"));
            bm.put("amount", r.get("amount"));
            items.add(bm);
        }
        return items;
    }

    public long countUserRelatedBookings(String userId) {
        Long cnt = jdbc.queryForObject(
                "SELECT COUNT(*) FROM bookings b LEFT JOIN chargers c ON c.id = b.\"chargerId\" " +
                "WHERE b.\"driverId\" = :uid OR c.\"hostId\" = :uid",
                new MapSqlParameterSource("uid", userId), Long.class
        );
        return cnt != null ? cnt : 0L;
    }

    public boolean hasOpenDisputeForBooking(String bookingId) {
        Long cnt = jdbc.queryForObject(
                "SELECT COUNT(*) FROM admin_disputes WHERE booking_id = :bid AND UPPER(status) <> 'RESOLVED'",
                new MapSqlParameterSource("bid", bookingId), Long.class
        );
        return cnt != null && cnt > 0;
    }

    private List<Map<String, Object>> mapAuditRows(List<Map<String, Object>> rows) {
        List<Map<String, Object>> items = new ArrayList<>();
        for (Map<String, Object> r : rows) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", r.get("id"));
            m.put("adminId", r.get("admin_id"));
            m.put("adminName", r.get("admin_name"));
            m.put("action", r.get("action"));
            m.put("targetEntity", r.get("target_entity"));
            m.put("targetType", r.get("target_type"));
            m.put("reason", r.get("reason"));
            m.put("beforeVal", r.get("before_val"));
            m.put("afterVal", r.get("after_val"));
            m.put("timestamp", toLocalDateTime(r.get("created_at")));
            items.add(m);
        }
        return items;
    }
}
