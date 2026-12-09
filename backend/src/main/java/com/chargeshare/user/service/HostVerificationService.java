package com.chargeshare.user.service;

import com.chargeshare.admin.entity.HostVerification;
import com.chargeshare.admin.repository.AdminQueryRepository;
import com.chargeshare.admin.repository.HostVerificationRepository;
import com.chargeshare.charger.entity.Charger;
import com.chargeshare.charger.repository.ChargerRepository;
import com.chargeshare.exception.ApiException;
import com.chargeshare.security.UserPrincipal;
import com.chargeshare.storage.dto.CloudinaryUploadResult;
import com.chargeshare.storage.service.CloudinaryStorageService;
import com.chargeshare.user.entity.User;
import com.chargeshare.user.repository.UserRepository;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class HostVerificationService {

    private static final int MAX_DOC_DATA_URL_LENGTH = 4_500_000; // ~3 MB base64 encoded file
    private static final Set<String> ALLOWED_MIME_TYPES = Set.of(
            "image/jpeg", "image/jpg", "image/png", "image/webp", "application/pdf"
    );

    private final HostVerificationRepository hostVerificationRepository;
    private final UserRepository userRepository;
    private final ChargerRepository chargerRepository;
    private final ObjectMapper objectMapper;
    private final CloudinaryStorageService cloudinaryStorageService;

    public CloudinaryUploadResult uploadDocument(UserPrincipal principal, MultipartFile file, String documentKey) {
        User host = resolveHostUser(principal);
        String safeKey = normalizeDocumentKey(documentKey);
        CloudinaryUploadResult result = cloudinaryStorageService.uploadKycDocument(file, host.getId(), safeKey.toLowerCase(Locale.ROOT));
        log.info("Uploaded KYC document {} for host {} to Cloudinary (publicId={})",
                safeKey, host.getId(), result.getPublicId());
        return result;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getMyVerification(UserPrincipal principal) {
        User host = resolveHostUser(principal);
        HostVerification hv = hostVerificationRepository.findByUserId(host.getId()).orElse(null);
        List<Charger> chargers = chargerRepository.findByHostId(host.getId());
        return buildHostResponse(host, hv, chargers);
    }

    @Transactional
    public Map<String, Object> submitVerification(UserPrincipal principal, Map<String, Object> body) {
        User host = resolveHostUser(principal);
        HostVerification existing = hostVerificationRepository.findByUserId(host.getId()).orElse(null);

        String fullName = trimOrNull(body.get("fullName"));
        String phoneNumber = trimOrNull(body.get("phoneNumber"));
        String idType = trimOrNull(body.get("idType"));
        String idNumber = trimOrNull(body.get("idNumber"));
        String ebConsumerNo = trimOrNull(body.get("ebConsumerNo"));
        String address = trimOrNull(body.get("address"));
        String pincode = trimOrNull(body.get("pincode"));
        String chargerLocation = trimOrNull(body.get("chargerLocation"));
        String chargerType = trimOrNull(body.get("chargerType"));

        if (!StringUtils.hasText(fullName) || fullName.length() < 2) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Full legal name is required.");
        }
        if (!StringUtils.hasText(phoneNumber) || phoneNumber.replaceAll("\\D", "").length() < 8) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "A valid contact number is required.");
        }
        if (!StringUtils.hasText(idType)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please select a government ID type.");
        }
        String maskedId;
        if (!StringUtils.hasText(idNumber)) {
            if (existing == null || (!StringUtils.hasText(existing.getRawIdNumber()) && !StringUtils.hasText(existing.getMaskedIdNumber()))) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Government ID number is required.");
            }
            if (StringUtils.hasText(existing.getRawIdNumber())) {
                idNumber = existing.getRawIdNumber();
                validateIdFormat(idType, idNumber);
                maskedId = maskIdNumber(idNumber);
            } else {
                maskedId = existing.getMaskedIdNumber();
            }
        } else {
            validateIdFormat(idType, idNumber);
            maskedId = maskIdNumber(idNumber);
        }

        if (!StringUtils.hasText(ebConsumerNo) || ebConsumerNo.length() < 4) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "EB consumer / service connection number is required.");
        }
        if (!StringUtils.hasText(address) || address.length() < 8) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Complete premises address is required.");
        }
        if (!StringUtils.hasText(pincode) || !pincode.matches("^\\d{6}$")) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please enter a valid 6-digit PIN code.");
        }

        List<Charger> hostChargers = chargerRepository.findByHostId(host.getId());
        if (!StringUtils.hasText(chargerLocation)) {
            chargerLocation = !hostChargers.isEmpty() && StringUtils.hasText(hostChargers.get(0).getAddress())
                    ? hostChargers.get(0).getAddress()
                    : address;
        }
        if (!StringUtils.hasText(chargerType)) {
            chargerType = !hostChargers.isEmpty()
                    ? formatChargersSummary(hostChargers)
                    : "Type 2 AC";
        }

        List<Map<String, Object>> existingDocs = existing != null ? parseDocumentsJson(existing.getDocumentsJson()) : List.of();
        List<Map<String, Object>> parsedDocs = sanitizeIncomingDocuments(
                body.get("documents"),
                existingDocs,
                idType,
                maskedId,
                ebConsumerNo,
                chargerType,
                chargerLocation,
                pincode
        );

        boolean hasAtLeastOneUploadedFile = parsedDocs.stream().anyMatch(d ->
                (d.get("fileUrl") != null && StringUtils.hasText(String.valueOf(d.get("fileUrl"))))
                        || (d.get("dataUrl") != null && StringUtils.hasText(String.valueOf(d.get("dataUrl"))))
        );
        if (!hasAtLeastOneUploadedFile) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please upload at least one verification document (Government ID or EB bill proof).");
        }

        String docsJson;
        try {
            docsJson = objectMapper.writeValueAsString(parsedDocs);
        } catch (Exception ex) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Unable to process uploaded verification documents.");
        }

        LocalDateTime now = LocalDateTime.now();
        String verifId = existing != null && StringUtils.hasText(existing.getId())
                ? existing.getId()
                : "VER-" + host.getId().substring(0, Math.min(8, host.getId().length())).toUpperCase();

        HostVerification hv = existing != null ? existing : new HostVerification();
        hv.setId(verifId);
        hv.setUserId(host.getId());
        hv.setFullName(fullName);
        hv.setContactNumber(phoneNumber);
        hv.setIdType(idType);
        hv.setMaskedIdNumber(maskedId);
        if (StringUtils.hasText(idNumber)) {
            hv.setRawIdNumber(idNumber.trim());
        }
        hv.setEbConsumerNo(ebConsumerNo);
        hv.setAddress(address);
        hv.setPincode(pincode);
        hv.setChargerLocation(chargerLocation);
        hv.setChargerType(chargerType);
        hv.setDocumentsJson(docsJson);
        hv.setStatus("PENDING");
        hv.setReviewNote(null);
        hv.setSubmittedAt(now);
        hv.setReviewedAt(null);
        hv.setReviewedBy(null);
        hostVerificationRepository.save(hv);

        host.setFullName(fullName);
        host.setPhoneNumber(phoneNumber);
        host.setIsVerified(false);
        userRepository.save(host);

        log.info("Host KYC verification submitted: userId={}, verifId={}, docsCount={}", host.getId(), verifId, parsedDocs.size());
        return buildHostResponse(host, hv, hostChargers);
    }

    private User resolveHostUser(UserPrincipal principal) {
        if (principal == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Authentication required.");
        }
        return userRepository.findById(principal.getId())
                .or(() -> userRepository.findByEmail(principal.getEmail()))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User account not found."));
    }

    private Map<String, Object> buildHostResponse(User host, HostVerification hv, List<Charger> chargers) {
        boolean hasSubmission = hv != null;
        String status = hasSubmission && StringUtils.hasText(hv.getStatus())
                ? hv.getStatus().toUpperCase()
                : (Boolean.TRUE.equals(host.getIsVerified()) ? "APPROVED" : "NOT_SUBMITTED");

        String defaultLocation = !chargers.isEmpty() && StringUtils.hasText(chargers.get(0).getAddress())
                ? chargers.get(0).getAddress()
                : "";
        String defaultType = !chargers.isEmpty() ? formatChargersSummary(chargers) : "";

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("hasSubmission", hasSubmission);
        out.put("cloudinaryConfigured", cloudinaryStorageService.isConfigured());
        out.put("id", hasSubmission ? hv.getId() : null);
        out.put("userId", host.getId());
        out.put("status", status);
        out.put("isVerifiedUser", Boolean.TRUE.equals(host.getIsVerified()));
        out.put("fullName", hasSubmission && StringUtils.hasText(hv.getFullName()) ? hv.getFullName() : host.getFullName());
        out.put("email", host.getEmail());
        out.put("phoneNumber", hasSubmission && StringUtils.hasText(hv.getContactNumber()) ? hv.getContactNumber() : (host.getPhoneNumber() != null ? host.getPhoneNumber() : ""));
        out.put("idType", hasSubmission && StringUtils.hasText(hv.getIdType()) ? hv.getIdType() : "Aadhaar");
        out.put("maskedIdNumber", hasSubmission && hv.getMaskedIdNumber() != null ? hv.getMaskedIdNumber() : "");
        out.put("ebConsumerNo", hasSubmission && hv.getEbConsumerNo() != null ? hv.getEbConsumerNo() : "");
        out.put("address", hasSubmission && hv.getAddress() != null ? hv.getAddress() : defaultLocation);
        out.put("pincode", hasSubmission && hv.getPincode() != null ? hv.getPincode() : "");
        out.put("chargerLocation", hasSubmission && StringUtils.hasText(hv.getChargerLocation()) ? hv.getChargerLocation() : defaultLocation);
        out.put("chargerType", hasSubmission && StringUtils.hasText(hv.getChargerType()) ? hv.getChargerType() : defaultType);
        out.put("reviewNote", hasSubmission ? hv.getReviewNote() : null);
        out.put("submittedAt", hasSubmission ? hv.getSubmittedAt() : null);
        out.put("reviewedAt", hasSubmission ? hv.getReviewedAt() : null);
        out.put("chargersListedCount", chargers.size());

        List<Map<String, Object>> docs = hasSubmission ? parseDocumentsJson(hv.getDocumentsJson()) : List.of();
        out.put("documents", docs);
        return out;
    }

    private List<Map<String, Object>> sanitizeIncomingDocuments(
            Object rawDocsObj,
            List<Map<String, Object>> existingDocs,
            String idType,
            String maskedId,
            String ebConsumerNo,
            String chargerType,
            String chargerLocation,
            String pincode
    ) {
        Map<String, Map<String, Object>> existingByKey = new HashMap<>();
        for (Map<String, Object> ed : existingDocs) {
            if (ed.get("key") != null) existingByKey.put(String.valueOf(ed.get("key")), ed);
        }

        Map<String, Map<String, Object>> incomingByKey = new LinkedHashMap<>();
        if (rawDocsObj instanceof List<?> list) {
            for (Object item : list) {
                if (!(item instanceof Map<?, ?> rawMap)) continue;
                String key = trimOrNull(rawMap.get("key"));
                if (!StringUtils.hasText(key)) continue;

                String label = trimOrNull(rawMap.get("label"));
                String documentType = trimOrNull(rawMap.get("documentType"));
                String fileName = trimOrNull(rawMap.get("fileName"));
                String mimeType = trimOrNull(rawMap.get("mimeType"));
                String fileUrl = firstNonBlank(
                        trimOrNull(rawMap.get("fileUrl")),
                        trimOrNull(rawMap.get("documentUrl")),
                        trimOrNull(rawMap.get("secureUrl"))
                );
                String publicId = trimOrNull(rawMap.get("publicId"));
                String dataUrl = trimOrNull(rawMap.get("dataUrl"));
                Long fileSize = rawMap.get("fileSize") instanceof Number num ? num.longValue() : null;

                if (StringUtils.hasText(fileUrl)) {
                    if (!fileUrl.startsWith("https://") && !fileUrl.startsWith("http://")) {
                        throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid uploaded document URL for '" + (fileName != null ? fileName : key) + "'.");
                    }
                    if (StringUtils.hasText(mimeType) && !ALLOWED_MIME_TYPES.contains(mimeType.toLowerCase(Locale.ROOT))) {
                        throw new ApiException(HttpStatus.BAD_REQUEST, "Unsupported file format for '" + (fileName != null ? fileName : key) + "'. Use JPG, PNG, WebP, or PDF.");
                    }
                    // Prefer Cloudinary URL over embedding base64 dataUrl in PostgreSQL
                    dataUrl = null;
                } else if (StringUtils.hasText(dataUrl)) {
                    if (dataUrl.length() > MAX_DOC_DATA_URL_LENGTH) {
                        throw new ApiException(HttpStatus.BAD_REQUEST, "Uploaded file '" + (fileName != null ? fileName : key) + "' exceeds the 3 MB limit.");
                    }
                    if (StringUtils.hasText(mimeType) && !ALLOWED_MIME_TYPES.contains(mimeType.toLowerCase(Locale.ROOT))) {
                        throw new ApiException(HttpStatus.BAD_REQUEST, "Unsupported file format for '" + (fileName != null ? fileName : key) + "'. Use JPG, PNG, or PDF.");
                    }
                } else if (existingByKey.containsKey(key) && Boolean.TRUE.equals(rawMap.get("keepExisting"))) {
                    Map<String, Object> prev = existingByKey.get(key);
                    fileName = trimOrNull(prev.get("fileName"));
                    mimeType = trimOrNull(prev.get("mimeType"));
                    fileUrl = firstNonBlank(trimOrNull(prev.get("fileUrl")), trimOrNull(prev.get("documentUrl")));
                    publicId = trimOrNull(prev.get("publicId"));
                    dataUrl = StringUtils.hasText(fileUrl) ? null : trimOrNull(prev.get("dataUrl"));
                    fileSize = prev.get("fileSize") instanceof Number num ? num.longValue() : fileSize;
                }

                Map<String, Object> doc = new LinkedHashMap<>();
                doc.put("key", key);
                doc.put("label", StringUtils.hasText(label) ? label : defaultLabelForKey(key));
                doc.put("documentType", StringUtils.hasText(documentType) ? documentType : defaultDocTypeForKey(key, idType, chargerType));
                doc.put("referenceNumber", defaultRefForKey(key, maskedId, ebConsumerNo, chargerLocation, pincode));
                doc.put("status", "PENDING");
                doc.put("submittedAt", LocalDateTime.now().toString());
                doc.put("requiresAuditReveal", "GOVERNMENT_ID".equals(key));
                doc.put("summary", defaultSummaryForKey(key, fileName));
                if (StringUtils.hasText(fileName)) doc.put("fileName", fileName);
                if (StringUtils.hasText(mimeType)) doc.put("mimeType", mimeType);
                if (fileSize != null) doc.put("fileSize", fileSize);
                if (StringUtils.hasText(fileUrl)) doc.put("fileUrl", fileUrl);
                if (StringUtils.hasText(publicId)) doc.put("publicId", publicId);
                if (StringUtils.hasText(dataUrl)) doc.put("dataUrl", dataUrl);

                incomingByKey.put(key, doc);
            }
        }

        // Preserve key order and ensure standard compliance rows reflect entered numbers
        List<Map<String, Object>> result = new ArrayList<>(incomingByKey.values());
        return result;
    }

    private List<Map<String, Object>> parseDocumentsJson(String json) {
        if (!StringUtils.hasText(json)) return List.of();
        try {
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (Exception ex) {
            return List.of();
        }
    }

    private String formatChargersSummary(List<Charger> chargers) {
        List<Map<String, Object>> list = chargers.stream().map(c -> {
            Map<String, Object> m = new HashMap<>();
            m.put("connectorType", c.getConnectorType() != null ? c.getConnectorType().name() : "TYPE_2");
            m.put("powerOutputKw", c.getPowerOutputKw());
            return m;
        }).toList();
        return AdminQueryRepository.formatChargerTypeSummary(list);
    }

    private void validateIdFormat(String idType, String rawId) {
        String clean = rawId.trim();
        if ("Aadhaar".equalsIgnoreCase(idType)) {
            String digits = clean.replaceAll("\\s+", "");
            if (!digits.matches("^\\d{12}$")) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Aadhaar number must be exactly 12 digits.");
            }
        } else if ("PAN".equalsIgnoreCase(idType)) {
            if (!clean.toUpperCase().matches("^[A-Z]{5}\\d{4}[A-Z]$")) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "PAN must be 10 characters (e.g. ABCDE1234F).");
            }
        } else if (clean.length() < 5) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please enter a valid document number.");
        }
    }

    private String maskIdNumber(String raw) {
        String clean = raw.replaceAll("\\s+", "");
        if (clean.length() <= 4) return "••••";
        String tail = clean.substring(clean.length() - 4);
        if (clean.length() == 12 && clean.matches("^\\d{12}$")) {
            return "•••• •••• " + tail;
        }
        return "•".repeat(Math.min(8, clean.length() - 4)) + tail;
    }

    private String defaultLabelForKey(String key) {
        return switch (key) {
            case "GOVERNMENT_ID" -> "Government Photo ID";
            case "EB_UTILITY_BILL" -> "Electricity Board (EB) Utility Bill";
            case "STATION_PREMISES" -> "Charger & Premises Proof";
            default -> key;
        };
    }

    private String defaultDocTypeForKey(String key, String idType, String chargerType) {
        return switch (key) {
            case "GOVERNMENT_ID" -> idType;
            case "EB_UTILITY_BILL" -> "EB Consumer Service Card / Bill";
            case "STATION_PREMISES" -> StringUtils.hasText(chargerType) ? chargerType : "Station Premises Photo";
            default -> "KYC Document";
        };
    }

    private String defaultRefForKey(String key, String maskedId, String ebNo, String location, String pincode) {
        return switch (key) {
            case "GOVERNMENT_ID" -> maskedId;
            case "EB_UTILITY_BILL" -> ebNo;
            case "STATION_PREMISES" -> StringUtils.hasText(pincode) && !location.contains(pincode)
                    ? location + " — " + pincode
                    : location;
            default -> "";
        };
    }

    private String defaultSummaryForKey(String key, String fileName) {
        if (StringUtils.hasText(fileName)) {
            return "Uploaded file: " + fileName;
        }
        return switch (key) {
            case "GOVERNMENT_ID" -> "Host KYC identity proof on file";
            case "EB_UTILITY_BILL" -> "Sanctioned load & tariff category check";
            case "STATION_PREMISES" -> "Station installation premises proof";
            default -> "Verification attachment";
        };
    }

    private String trimOrNull(Object val) {
        if (val == null) return null;
        String s = String.valueOf(val).trim();
        return s.isEmpty() ? null : s;
    }

    private static String firstNonBlank(String... values) {
        for (String v : values) {
            if (StringUtils.hasText(v)) return v;
        }
        return null;
    }

    private static String normalizeDocumentKey(String key) {
        if (!StringUtils.hasText(key)) return "GOVERNMENT_ID";
        String upper = key.trim().toUpperCase(Locale.ROOT);
        if ("EB_UTILITY_BILL".equals(upper) || "STATION_PREMISES".equals(upper) || "GOVERNMENT_ID".equals(upper)) {
            return upper;
        }
        return "GOVERNMENT_ID";
    }
}
