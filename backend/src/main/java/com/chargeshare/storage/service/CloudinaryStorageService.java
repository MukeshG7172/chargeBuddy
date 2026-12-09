package com.chargeshare.storage.service;

import com.chargeshare.exception.ApiException;
import com.chargeshare.storage.dto.CloudinaryUploadResult;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.time.Instant;
import java.util.*;

/**
 * Handles signed server-side uploads of Host KYC verification documents to Cloudinary.
 * Supports either individual CLOUDINARY_CLOUD_NAME / CLOUDINARY_API_KEY / CLOUDINARY_API_SECRET
 * properties or a single CLOUDINARY_URL=cloudinary://api_key:api_secret@cloud_name URI.
 */
@Slf4j
@Service
public class CloudinaryStorageService {

    private static final long MAX_FILE_BYTES = 5L * 1024 * 1024; // 5 MB
    private static final Set<String> ALLOWED_CONTENT_TYPES = Set.of(
            "image/jpeg",
            "image/jpg",
            "image/png",
            "image/webp",
            "application/pdf"
    );
    private static final Set<String> ALLOWED_EXTENSIONS = Set.of("jpg", "jpeg", "png", "webp", "pdf");
    private static final TypeReference<Map<String, Object>> MAP_TYPE = new TypeReference<>() {};

    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;
    private final String cloudName;
    private final String apiKey;
    private final String apiSecret;
    private final String baseFolder;

    public record CloudinaryCredentials(String cloudName, String apiKey, String apiSecret) {
        public boolean isValid() {
            return isRealValue(cloudName) && isRealValue(apiKey) && isRealValue(apiSecret);
        }
    }

    @Autowired
    public CloudinaryStorageService(
            ObjectMapper objectMapper,
            @Value("${app.cloudinary.cloud-name:}") String cloudName,
            @Value("${app.cloudinary.api-key:}") String apiKey,
            @Value("${app.cloudinary.api-secret:}") String apiSecret,
            @Value("${app.cloudinary.url:}") String cloudinaryUrl,
            @Value("${app.cloudinary.folder:chargebuddy/kyc}") String baseFolder
    ) {
        this(
                objectMapper,
                HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(15)).build(),
                cloudName,
                apiKey,
                apiSecret,
                cloudinaryUrl,
                baseFolder
        );
    }

    CloudinaryStorageService(
            ObjectMapper objectMapper,
            HttpClient httpClient,
            String cloudName,
            String apiKey,
            String apiSecret,
            String cloudinaryUrl,
            String baseFolder
    ) {
        this.objectMapper = objectMapper;
        this.httpClient = httpClient;
        CloudinaryCredentials resolved = resolveCredentials(cloudName, apiKey, apiSecret, cloudinaryUrl);
        this.cloudName = resolved.cloudName();
        this.apiKey = resolved.apiKey();
        this.apiSecret = resolved.apiSecret();
        this.baseFolder = StringUtils.hasText(baseFolder) ? baseFolder.trim().replaceAll("^/+|/+$", "") : "chargebuddy/kyc";
    }

    public boolean isConfigured() {
        return isRealValue(cloudName) && isRealValue(apiKey) && isRealValue(apiSecret);
    }

    public CloudinaryUploadResult uploadKycDocument(MultipartFile file, String userId, String documentKind) {
        validateFile(file);

        if (!isConfigured()) {
            throw new ApiException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Cloudinary is not configured yet. Please replace CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in backend/.env."
            );
        }

        String safeUserId = sanitizeSegment(userId, "host");
        String safeKind = sanitizeSegment(documentKind, "document");
        String folder = baseFolder + "/" + safeUserId;
        String timestamp = String.valueOf(Instant.now().getEpochSecond());
        String publicId = safeKind + "_" + timestamp + "_" + UUID.randomUUID().toString().substring(0, 6);

        Map<String, String> signedParams = new TreeMap<>();
        signedParams.put("folder", folder);
        signedParams.put("public_id", publicId);
        signedParams.put("timestamp", timestamp);

        String signature = signParams(signedParams, apiSecret);

        String boundary = "----ChargeBuddyBoundary" + UUID.randomUUID().toString().replace("-", "");
        byte[] body;
        try {
            body = buildMultipartBody(boundary, signedParams, signature, file);
        } catch (IOException ex) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Unable to read uploaded KYC file: " + ex.getMessage());
        }

        String endpoint = "https://api.cloudinary.com/v1_1/" + cloudName + "/auto/upload";
        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(endpoint))
                .timeout(Duration.ofSeconds(30))
                .header("Content-Type", "multipart/form-data; boundary=" + boundary)
                .POST(HttpRequest.BodyPublishers.ofByteArray(body))
                .build();

        HttpResponse<String> response;
        try {
            response = httpClient.send(request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new ApiException(HttpStatus.BAD_GATEWAY, "Cloudinary upload was interrupted. Please try again.");
        } catch (IOException ex) {
            log.warn("Cloudinary network failure during KYC upload for user {}: {}", safeUserId, ex.getMessage());
            throw new ApiException(HttpStatus.BAD_GATEWAY, "Could not reach Cloudinary upload service: " + ex.getMessage());
        }

        Map<String, Object> payload = parseJson(response.body());
        if (response.statusCode() < 200 || response.statusCode() >= 300) {
            String errMsg = extractCloudinaryError(payload, response.statusCode());
            log.warn("Cloudinary rejected KYC upload (status={}): {}", response.statusCode(), errMsg);
            throw new ApiException(HttpStatus.BAD_GATEWAY, "Cloudinary upload failed: " + errMsg);
        }

        String secureUrl = stringOrNull(payload.get("secure_url"));
        String url = stringOrNull(payload.get("url"));
        if (!StringUtils.hasText(secureUrl) && !StringUtils.hasText(url)) {
            throw new ApiException(HttpStatus.BAD_GATEWAY, "Cloudinary response did not include an uploaded asset URL.");
        }

        return CloudinaryUploadResult.builder()
                .url(StringUtils.hasText(url) ? url : secureUrl)
                .secureUrl(StringUtils.hasText(secureUrl) ? secureUrl : url)
                .publicId(stringOrNull(payload.get("public_id")))
                .format(stringOrNull(payload.get("format")))
                .resourceType(stringOrNull(payload.get("resource_type")))
                .bytes(payload.get("bytes") instanceof Number n ? n.longValue() : file.getSize())
                .originalFilename(file.getOriginalFilename())
                .build();
    }

    static CloudinaryCredentials resolveCredentials(String cloudName, String apiKey, String apiSecret, String cloudinaryUrl) {
        if (isRealValue(cloudName) && isRealValue(apiKey) && isRealValue(apiSecret)) {
            return new CloudinaryCredentials(cloudName.trim(), apiKey.trim(), apiSecret.trim());
        }
        if (StringUtils.hasText(cloudinaryUrl)) {
            String trimmed = cloudinaryUrl.trim();
            if (trimmed.startsWith("cloudinary://")) {
                try {
                    URI uri = URI.create(trimmed);
                    String userInfo = uri.getUserInfo();
                    String host = uri.getHost();
                    if (StringUtils.hasText(userInfo) && userInfo.contains(":") && isRealValue(host)) {
                        String[] parts = userInfo.split(":", 2);
                        if (isRealValue(parts[0]) && isRealValue(parts[1])) {
                            return new CloudinaryCredentials(host.trim(), parts[0].trim(), parts[1].trim());
                        }
                    }
                } catch (Exception ignored) {
                    // Invalid CLOUDINARY_URL falls back to unconfigured state
                }
            }
        }
        return new CloudinaryCredentials(
                cloudName != null ? cloudName.trim() : "",
                apiKey != null ? apiKey.trim() : "",
                apiSecret != null ? apiSecret.trim() : ""
        );
    }

    static String signParams(Map<String, String> sortedParams, String apiSecret) {
        StringBuilder sb = new StringBuilder();
        for (Map.Entry<String, String> entry : sortedParams.entrySet()) {
            if (!StringUtils.hasText(entry.getValue())) continue;
            if (!sb.isEmpty()) sb.append('&');
            sb.append(entry.getKey()).append('=').append(entry.getValue());
        }
        sb.append(apiSecret);

        try {
            MessageDigest md = MessageDigest.getInstance("SHA-1");
            byte[] digest = md.digest(sb.toString().getBytes(StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder(digest.length * 2);
            for (byte b : digest) {
                hex.append(String.format("%02x", b));
            }
            return hex.toString();
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-1 algorithm unavailable", ex);
        }
    }

    private void validateFile(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please select a KYC document image or PDF to upload.");
        }
        if (file.getSize() > MAX_FILE_BYTES) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "File exceeds 5 MB. Please upload a compressed document.");
        }

        String contentType = file.getContentType() != null ? file.getContentType().toLowerCase(Locale.ROOT).trim() : "";
        String filename = file.getOriginalFilename() != null ? file.getOriginalFilename().trim() : "";
        String ext = "";
        int dotIdx = filename.lastIndexOf('.');
        if (dotIdx >= 0 && dotIdx < filename.length() - 1) {
            ext = filename.substring(dotIdx + 1).toLowerCase(Locale.ROOT);
        }

        boolean validMime = ALLOWED_CONTENT_TYPES.contains(contentType);
        boolean validExt = ALLOWED_EXTENSIONS.contains(ext);

        if (!validMime && !(contentType.isEmpty() || "application/octet-stream".equals(contentType))) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid file type. Please upload a JPG, PNG, WEBP, or PDF document.");
        }
        if (!validMime && !validExt) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid file type. Please upload a JPG, PNG, WEBP, or PDF document.");
        }
        if (StringUtils.hasText(ext) && !validExt) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Unsupported file extension. Allowed: JPG, PNG, WEBP, PDF.");
        }
    }

    private byte[] buildMultipartBody(
            String boundary,
            Map<String, String> params,
            String signature,
            MultipartFile file
    ) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        Map<String, String> allFields = new LinkedHashMap<>(params);
        allFields.put("api_key", apiKey);
        allFields.put("signature", signature);

        for (Map.Entry<String, String> entry : allFields.entrySet()) {
            writeString(out, "--" + boundary + "\r\n");
            writeString(out, "Content-Disposition: form-data; name=\"" + entry.getKey() + "\"\r\n\r\n");
            writeString(out, entry.getValue() + "\r\n");
        }

        String filename = StringUtils.hasText(file.getOriginalFilename())
                ? file.getOriginalFilename().replace("\"", "_")
                : "kyc_document";
        String contentType = StringUtils.hasText(file.getContentType())
                ? file.getContentType()
                : "application/octet-stream";

        writeString(out, "--" + boundary + "\r\n");
        writeString(out, "Content-Disposition: form-data; name=\"file\"; filename=\"" + filename + "\"\r\n");
        writeString(out, "Content-Type: " + contentType + "\r\n\r\n");
        out.write(file.getBytes());
        writeString(out, "\r\n--" + boundary + "--\r\n");
        return out.toByteArray();
    }

    private static void writeString(ByteArrayOutputStream out, String value) throws IOException {
        out.write(value.getBytes(StandardCharsets.UTF_8));
    }

    private Map<String, Object> parseJson(String raw) {
        if (!StringUtils.hasText(raw)) return Map.of();
        try {
            return objectMapper.readValue(raw, MAP_TYPE);
        } catch (Exception ex) {
            return Map.of();
        }
    }

    @SuppressWarnings("unchecked")
    private String extractCloudinaryError(Map<String, Object> payload, int statusCode) {
        Object errObj = payload.get("error");
        if (errObj instanceof Map<?, ?> errMap) {
            Object msg = ((Map<Object, Object>) errMap).get("message");
            if (msg != null && StringUtils.hasText(String.valueOf(msg))) {
                return String.valueOf(msg);
            }
        }
        return "HTTP " + statusCode;
    }

    private static boolean isRealValue(String value) {
        if (!StringUtils.hasText(value)) return false;
        String lower = value.trim().toLowerCase(Locale.ROOT);
        return !lower.startsWith("your_")
                && !lower.contains("placeholder")
                && !lower.equals("changeme")
                && !lower.startsWith("<");
    }

    private static String sanitizeSegment(String value, String fallback) {
        if (!StringUtils.hasText(value)) return fallback;
        String cleaned = value.trim().replaceAll("[^A-Za-z0-9_-]", "_");
        return cleaned.isEmpty() ? fallback : cleaned;
    }

    private static String stringOrNull(Object value) {
        return value != null ? String.valueOf(value) : null;
    }
}
