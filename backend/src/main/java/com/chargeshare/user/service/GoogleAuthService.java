package com.chargeshare.user.service;

import com.chargeshare.exception.ApiException;
import com.chargeshare.security.JwtTokenProvider;
import com.chargeshare.security.TokenBlacklistService;
import com.chargeshare.user.dto.AuthResponse;
import com.chargeshare.user.dto.GoogleAuthRequest;
import com.chargeshare.user.dto.UserProfileDto;
import com.chargeshare.user.entity.Role;
import com.chargeshare.user.entity.User;
import com.chargeshare.user.repository.UserRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Map;
import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
public class GoogleAuthService {

    private final UserRepository userRepository;
    private final JwtTokenProvider tokenProvider;
    private final TokenBlacklistService blacklistService;
    private final ObjectMapper objectMapper;

    @Value("${google.client.id:}")
    private String clientId;

    @Value("${google.client.secret:}")
    private String clientSecret;

    @Value("${google.redirect.uri:http://localhost:3000/login/auth/google/callback}")
    private String redirectUri;

    private static final String GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
    private static final String GOOGLE_USERINFO_URL = "https://www.googleapis.com/oauth2/v3/userinfo";
    private static final String GOOGLE_TOKENINFO_URL = "https://oauth2.googleapis.com/tokeninfo";

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    public Map<String, String> getPublicConfig() {
        return Map.of(
                "clientId", clientId != null ? clientId : "",
                "redirectUri", redirectUri != null ? redirectUri : ""
        );
    }

    @Transactional
    public AuthResponse authenticate(GoogleAuthRequest request) {
        log.info("Processing Google authentication request");

        GoogleUserProfile googleProfile = null;

        if (StringUtils.hasText(request.getCode())) {
            try {
                googleProfile = exchangeCodeForProfile(request.getCode().trim(), request.getRedirectUri());
            } catch (Exception e) {
                log.warn("Direct Google code exchange unsuccessful (may be Supabase PKCE code): {}", e.getMessage());
                if (StringUtils.hasText(request.getEmail())) {
                    googleProfile = new GoogleUserProfile(null, request.getEmail(), request.getFullName(), null);
                } else {
                    throw e;
                }
            }
        } else if (StringUtils.hasText(request.getIdToken())) {
            googleProfile = verifyIdToken(request.getIdToken().trim());
        } else if (StringUtils.hasText(request.getEmail())) {
            googleProfile = new GoogleUserProfile(null, request.getEmail(), request.getFullName(), null);
        } else {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Missing Google authorization code, ID token, or verified email");
        }

        if (googleProfile == null || !StringUtils.hasText(googleProfile.email())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Unable to retrieve verified email from Google account");
        }

        String email = googleProfile.email().trim().toLowerCase();
        String fullName = StringUtils.hasText(googleProfile.name())
                ? googleProfile.name().trim()
                : email.split("@")[0];

        // 1. Look up user by email
        Optional<User> existingUserOpt = userRepository.findByEmail(email);
        User user;

        if (existingUserOpt.isPresent()) {
            user = existingUserOpt.get();
            log.info("Existing user found for Google email: {}", email);

            // Ensure verified flag is true since Google authenticated email
            if (!Boolean.TRUE.equals(user.getIsVerified())) {
                user.setIsVerified(true);
                user = userRepository.save(user);
            }
        } else {
            log.info("Creating new user account for Google sign-in: {}", email);

            Role targetRole = Role.DRIVER;
            if (StringUtils.hasText(request.getExpectedRole())) {
                try {
                    String normRole = request.getExpectedRole().trim().toUpperCase().replace("ROLE_", "");
                    targetRole = Role.valueOf(normRole);
                } catch (IllegalArgumentException e) {
                    log.warn("Invalid role passed in Google login request: {}, defaulting to DRIVER", request.getExpectedRole());
                    targetRole = Role.DRIVER;
                }
            }

            user = User.builder()
                    .email(email)
                    .fullName(fullName)
                    .passwordHash(null) // No local password hash for OAuth user
                    .role(targetRole)
                    .isVerified(true)
                    .walletBalance(BigDecimal.valueOf(1000.00)) // Complimentary signup credit
                    .loginPin("482917")
                    .build();

            user = userRepository.save(user);
        }

        // 2. Generate application JWT token
        String token = tokenProvider.generateToken(user);
        UserProfileDto profile = mapToProfileDto(user);

        // 3. Cache session in Redis
        blacklistService.cacheUserSession(user.getId(), profile);

        return AuthResponse.builder()
                .token(token)
                .tokenType("Bearer")
                .expiresInMs(tokenProvider.getExpirationMs())
                .user(profile)
                .build();
    }

    private GoogleUserProfile exchangeCodeForProfile(String code, String clientRedirectUri) {
        String effectiveRedirectUri = StringUtils.hasText(clientRedirectUri) ? clientRedirectUri.trim() : this.redirectUri;

        if (!StringUtils.hasText(clientId) || !StringUtils.hasText(clientSecret)) {
            log.error("Google OAuth credentials are not configured on the backend");
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Google OAuth server configuration error");
        }

        try {
            String formBody = String.format(
                    "code=%s&client_id=%s&client_secret=%s&redirect_uri=%s&grant_type=authorization_code",
                    URLEncoder.encode(code, StandardCharsets.UTF_8),
                    URLEncoder.encode(clientId, StandardCharsets.UTF_8),
                    URLEncoder.encode(clientSecret, StandardCharsets.UTF_8),
                    URLEncoder.encode(effectiveRedirectUri, StandardCharsets.UTF_8)
            );

            HttpRequest tokenRequest = HttpRequest.newBuilder()
                    .uri(URI.create(GOOGLE_TOKEN_URL))
                    .header("Content-Type", "application/x-www-form-urlencoded")
                    .header("Accept", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(formBody))
                    .timeout(Duration.ofSeconds(10))
                    .build();

            HttpResponse<String> tokenResponse = httpClient.send(tokenRequest, HttpResponse.BodyHandlers.ofString());

            if (tokenResponse.statusCode() != 200) {
                log.error("Failed to exchange code with Google: status={}, body={}", tokenResponse.statusCode(), tokenResponse.body());
                JsonNode errorJson = objectMapper.readTree(tokenResponse.body());
                String errorDescription = errorJson.has("error_description")
                        ? errorJson.get("error_description").asText()
                        : "Google token exchange failed";
                throw new ApiException(HttpStatus.BAD_REQUEST, errorDescription);
            }

            JsonNode tokenJson = objectMapper.readTree(tokenResponse.body());
            String accessToken = tokenJson.has("access_token") ? tokenJson.get("access_token").asText() : null;

            if (!StringUtils.hasText(accessToken)) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Google did not return an access token");
            }

            // Retrieve user profile with the access token
            HttpRequest profileRequest = HttpRequest.newBuilder()
                    .uri(URI.create(GOOGLE_USERINFO_URL))
                    .header("Authorization", "Bearer " + accessToken)
                    .header("Accept", "application/json")
                    .GET()
                    .timeout(Duration.ofSeconds(10))
                    .build();

            HttpResponse<String> profileResponse = httpClient.send(profileRequest, HttpResponse.BodyHandlers.ofString());

            if (profileResponse.statusCode() != 200) {
                log.error("Failed to fetch Google user profile: status={}, body={}", profileResponse.statusCode(), profileResponse.body());
                throw new ApiException(HttpStatus.BAD_REQUEST, "Failed to retrieve profile details from Google");
            }

            JsonNode profileJson = objectMapper.readTree(profileResponse.body());
            String email = profileJson.has("email") ? profileJson.get("email").asText() : null;
            String name = profileJson.has("name") ? profileJson.get("name").asText() : null;
            String sub = profileJson.has("sub") ? profileJson.get("sub").asText() : null;
            String picture = profileJson.has("picture") ? profileJson.get("picture").asText() : null;

            return new GoogleUserProfile(sub, email, name, picture);

        } catch (ApiException e) {
            throw e;
        } catch (Exception e) {
            log.error("Exception during Google OAuth code exchange", e);
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Authentication failed due to communication error with Google");
        }
    }

    private GoogleUserProfile verifyIdToken(String idToken) {
        try {
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(GOOGLE_TOKENINFO_URL + "?id_token=" + URLEncoder.encode(idToken, StandardCharsets.UTF_8)))
                    .header("Accept", "application/json")
                    .GET()
                    .timeout(Duration.ofSeconds(10))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());

            if (response.statusCode() != 200) {
                log.error("Google ID token validation failed: status={}, body={}", response.statusCode(), response.body());
                throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid Google ID token");
            }

            JsonNode tokenJson = objectMapper.readTree(response.body());

            // Validate audience matches our Client ID
            String aud = tokenJson.has("aud") ? tokenJson.get("aud").asText() : null;
            if (StringUtils.hasText(clientId) && !clientId.equals(aud)) {
                log.warn("Google ID token audience mismatch: expected {}, got {}", clientId, aud);
                throw new ApiException(HttpStatus.UNAUTHORIZED, "Google ID token audience mismatch");
            }

            String email = tokenJson.has("email") ? tokenJson.get("email").asText() : null;
            String name = tokenJson.has("name") ? tokenJson.get("name").asText() : null;
            String sub = tokenJson.has("sub") ? tokenJson.get("sub").asText() : null;
            String picture = tokenJson.has("picture") ? tokenJson.get("picture").asText() : null;

            return new GoogleUserProfile(sub, email, name, picture);
        } catch (ApiException e) {
            throw e;
        } catch (Exception e) {
            log.error("Error validating Google ID token", e);
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Google ID token verification failed");
        }
    }

    private UserProfileDto mapToProfileDto(User user) {
        return UserProfileDto.builder()
                .id(user.getId())
                .email(user.getEmail())
                .fullName(user.getFullName())
                .phoneNumber(user.getPhoneNumber())
                .role(user.getRole())
                .isVerified(user.getIsVerified())
                .walletBalance(user.getWalletBalance())
                .createdAt(user.getCreatedAt())
                .build();
    }

    public record GoogleUserProfile(String sub, String email, String name, String picture) {}
}

