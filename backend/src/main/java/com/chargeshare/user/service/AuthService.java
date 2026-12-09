package com.chargeshare.user.service;

import com.chargeshare.exception.ApiException;
import com.chargeshare.security.JwtTokenProvider;
import com.chargeshare.security.TokenBlacklistService;
import com.chargeshare.user.dto.AuthResponse;
import com.chargeshare.user.dto.LoginRequest;
import com.chargeshare.user.dto.RegisterRequest;
import com.chargeshare.user.dto.UserProfileDto;
import com.chargeshare.user.entity.Role;
import com.chargeshare.user.entity.User;
import com.chargeshare.user.repository.UserRepository;
import com.chargeshare.vehicle.entity.ConnectorType;
import com.chargeshare.vehicle.entity.Vehicle;
import com.chargeshare.vehicle.repository.VehicleRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.util.Date;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final VehicleRepository vehicleRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider tokenProvider;
    private final TokenBlacklistService blacklistService;
    private final VerificationService verificationService;

    @Transactional
    public AuthResponse login(LoginRequest request) {
        String email = request.getEmail().trim().toLowerCase();

        // 1. Rate limiting check via Redis
        if (blacklistService.isRateLimited(email)) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "Too many login attempts. Please try again in 1 minute.");
        }

        // 2. Lookup user in Supabase database
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new BadCredentialsException("No account found with email: " + email));

        // 3. Verify credentials (Password or PIN)
        boolean authenticated = false;

        // Try password if provided
        if (StringUtils.hasText(request.getPassword()) && StringUtils.hasText(user.getPasswordHash())) {
            authenticated = passwordEncoder.matches(request.getPassword(), user.getPasswordHash());
        }

        // Fallback or direct check with login PIN (Charge Buddy Quick PIN e.g. 482917 / 992041)
        if (!authenticated && StringUtils.hasText(request.getLoginPin())) {
            authenticated = request.getLoginPin().trim().equals(user.getLoginPin());
        }

        // Also check if the password field itself contains the Quick PIN
        if (!authenticated && StringUtils.hasText(request.getPassword()) && StringUtils.hasText(user.getLoginPin())) {
            authenticated = request.getPassword().trim().equals(user.getLoginPin());
        }

        if (!authenticated) {
            log.warn("Failed authentication attempt for email: {}", email);
            throw new BadCredentialsException("Invalid password or login PIN");
        }

        // Strict role verification if portal specifies an expected role
        if (StringUtils.hasText(request.getExpectedRole())) {
            String expected = request.getExpectedRole().trim().toUpperCase().replace("ROLE_", "");
            String userRole = user.getRole().name().toUpperCase().replace("ROLE_", "");
            boolean isMatch = userRole.equals(expected) || 
                    (expected.contains("FLEET") && userRole.contains("FLEET"));
            if (!isMatch) {
                log.warn("Role mismatch: user {} with role {} attempted login to {} portal", email, userRole, expected);
                throw new ApiException(HttpStatus.FORBIDDEN, 
                        "Access restricted: This account is registered as " + userRole + 
                        ", but you are signing in to the " + expected + " portal.");
            }
        }

        // 4. Clear rate-limit counter on success
        blacklistService.clearRateLimit(email);

        // 5. Generate JWT token
        String token = tokenProvider.generateToken(user);
        UserProfileDto profile = mapToProfileDto(user);

        // 6. Cache user session in Redis
        blacklistService.cacheUserSession(user.getId(), profile);

        return AuthResponse.builder()
                .token(token)
                .tokenType("Bearer")
                .expiresInMs(tokenProvider.getExpirationMs())
                .user(profile)
                .build();
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String email = request.getEmail().trim().toLowerCase();

        if (userRepository.existsByEmail(email)) {
            throw new ApiException(HttpStatus.CONFLICT, "User with email '" + email + "' already exists");
        }

        String passwordHash = StringUtils.hasText(request.getPassword()) 
                ? passwordEncoder.encode(request.getPassword()) 
                : null;

        String pin = StringUtils.hasText(request.getLoginPin()) ? request.getLoginPin().trim() : "482917";
        boolean emailPreVerified = verificationService.consumePreRegisteredEmailVerified(email);

        User user = User.builder()
                .email(email)
                .passwordHash(passwordHash)
                .fullName(request.getFullName().trim())
                .phoneNumber(request.getPhoneNumber())
                .role(request.getRole() != null ? request.getRole() : Role.DRIVER)
                .loginPin(pin)
                .isVerified(emailPreVerified)
                .walletBalance(BigDecimal.valueOf(1000.00)) // Complimentary signup credit
                .build();

        user = userRepository.save(user);

        // If DRIVER registered vehicle details, create Vehicle record
        if (StringUtils.hasText(request.getVehicleMakeModel()) && user.getRole() == Role.DRIVER) {
            Vehicle vehicle = Vehicle.builder()
                    .user(user)
                    .makeModel(request.getVehicleMakeModel().trim())
                    .regNumber(request.getVehicleRegNumber())
                    .connectorType(request.getVehicleConnectorType() != null ? request.getVehicleConnectorType() : ConnectorType.TYPE_2)
                    .batteryCapacityKwh(request.getBatteryCapacityKwh() != null ? request.getBatteryCapacityKwh() : 40.5)
                    .maxChargingRateKw(request.getMaxChargingRateKw() != null ? request.getMaxChargingRateKw() : 30.0)
                    .efficiencyKmPerKwh(7.0)
                    .isDefault(true)
                    .build();
            vehicleRepository.save(vehicle);
        }

        String token = tokenProvider.generateToken(user);
        UserProfileDto profile = mapToProfileDto(user);

        blacklistService.cacheUserSession(user.getId(), profile);

        return AuthResponse.builder()
                .token(token)
                .tokenType("Bearer")
                .expiresInMs(tokenProvider.getExpirationMs())
                .user(profile)
                .build();
    }

    public void logout(String bearerToken) {
        if (!StringUtils.hasText(bearerToken)) return;

        String jwt = bearerToken.startsWith("Bearer ") ? bearerToken.substring(7) : bearerToken;

        if (tokenProvider.validateToken(jwt)) {
            String jti = tokenProvider.getJtiFromToken(jwt);
            String userId = tokenProvider.getUserIdFromToken(jwt);
            Date expiration = tokenProvider.getExpirationDateFromToken(jwt);
            long remainingMs = expiration.getTime() - System.currentTimeMillis();

            if (remainingMs > 0) {
                blacklistService.blacklistToken(jti, remainingMs);
            }
            blacklistService.evictUserSession(userId);
            log.info("User [{}] successfully logged out. Token revoked.", userId);
        }
    }

    public UserProfileDto getCurrentUserProfile(String userId) {
        UserProfileDto cached = blacklistService.getCachedUserSession(userId);
        if (cached != null) {
            return cached;
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found"));

        UserProfileDto profile = mapToProfileDto(user);
        blacklistService.cacheUserSession(userId, profile);
        return profile;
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
}

