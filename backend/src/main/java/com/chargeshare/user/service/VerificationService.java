package com.chargeshare.user.service;

import com.chargeshare.exception.ApiException;
import com.chargeshare.notification.service.EmailService;
import com.chargeshare.security.TokenBlacklistService;
import com.chargeshare.user.dto.UserProfileDto;
import com.chargeshare.user.dto.VerificationStatusResponseDTO;
import com.chargeshare.user.dto.VerifyOtpRequestDTO;
import com.chargeshare.user.entity.User;
import com.chargeshare.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.security.SecureRandom;
import java.util.concurrent.TimeUnit;

@Slf4j
@Service
@RequiredArgsConstructor
public class VerificationService {

    private final UserRepository userRepository;
    private final RedisTemplate<String, Object> redisTemplate;
    private final TokenBlacklistService blacklistService;
    private final EmailService emailService;
    private final SecureRandom secureRandom = new SecureRandom();

    public static final String MASTER_DEV_PIN = "482917";
    private static final String OTP_EMAIL_PREFIX = "verify:otp:email:";
    private static final String OTP_PHONE_PREFIX = "verify:otp:phone:";
    private static final String STATE_EMAIL_PREFIX = "verify:state:email:";
    private static final String STATE_PHONE_PREFIX = "verify:state:phone:";

    private static final long OTP_TTL_MINUTES = 10;
    private static final long STATE_TTL_DAYS = 30;

    /**
     * Dispatch 6-digit OTP to user's Email address.
     */
    public VerificationStatusResponseDTO sendEmailOtp(String email, String userId) {
        User user = resolveUser(email, userId);
        String targetEmail = (user != null && StringUtils.hasText(user.getEmail()))
                ? user.getEmail()
                : (email != null ? email.trim().toLowerCase() : null);

        if (!StringUtils.hasText(targetEmail)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Email address is required to dispatch verification OTP.");
        }

        String otp = generateOtp();
        String redisKey = OTP_EMAIL_PREFIX + targetEmail;

        try {
            redisTemplate.opsForValue().set(redisKey, otp, OTP_TTL_MINUTES, TimeUnit.MINUTES);
        } catch (Exception e) {
            log.warn("Redis unavailable while storing email OTP for {}: {}", targetEmail, e.getMessage());
        }

        // Dispatch real email via SMTP if configured
        String recipientName = user != null && StringUtils.hasText(user.getFullName()) ? user.getFullName() : null;
        boolean emailSent = false;
        try {
            emailSent = emailService.sendOtpEmail(targetEmail, otp, recipientName);
        } catch (Exception e) {
            log.warn("EmailService dispatch error for [{}]: {}", targetEmail, e.getMessage());
        }

        log.info("[OTP DISPATCH] ══════════════════════════════════════════════════");
        log.info("[OTP DISPATCH] Email OTP generated for [{}]: {}", targetEmail, otp);
        log.info("[OTP DISPATCH] SMTP Delivery Status: {}", emailSent ? "SENT via SMTP" : "LOCAL/LOG (Configure SMTP in backend/.env to deliver to inbox)");
        log.info("[OTP DISPATCH] Quick Dev PIN [{}] is also accepted.", MASTER_DEV_PIN);
        log.info("[OTP DISPATCH] ══════════════════════════════════════════════════");

        String uid = user != null ? user.getId() : userId;
        boolean emailVer = uid != null && isEmailVerifiedInRedis(uid);
        boolean phoneVer = uid != null && isPhoneVerifiedInRedis(uid);
        boolean fullyVer = user != null && Boolean.TRUE.equals(user.getIsVerified());

        return VerificationStatusResponseDTO.builder()
                .userId(uid)
                .email(targetEmail)
                .phoneNumber(user != null ? user.getPhoneNumber() : null)
                .emailVerified(fullyVer || emailVer)
                .phoneVerified(fullyVer || phoneVer)
                .isVerified(fullyVer)
                .message("Verification code sent to email: " + maskEmail(targetEmail))
                .emailOtpPreview(otp)
                .build();
    }

    /**
     * Dispatch 6-digit OTP to user's Mobile Phone Number.
     */
    public VerificationStatusResponseDTO sendPhoneOtp(String phoneNumber, String userId) {
        User user = resolveUser(null, userId);
        String targetPhone = StringUtils.hasText(phoneNumber)
                ? phoneNumber.trim()
                : (user != null ? user.getPhoneNumber() : null);

        if (!StringUtils.hasText(targetPhone)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Phone number is required to dispatch SMS verification OTP.");
        }

        // If user didn't have phone number in DB, record it
        if (user != null && !StringUtils.hasText(user.getPhoneNumber())) {
            user.setPhoneNumber(targetPhone);
            userRepository.save(user);
        }

        String otp = generateOtp();
        String redisKey = OTP_PHONE_PREFIX + targetPhone;

        try {
            redisTemplate.opsForValue().set(redisKey, otp, OTP_TTL_MINUTES, TimeUnit.MINUTES);
        } catch (Exception e) {
            log.warn("Redis unavailable while storing phone OTP for {}: {}", targetPhone, e.getMessage());
        }

        log.info("[OTP DISPATCH] ══════════════════════════════════════════════════");
        log.info("[OTP DISPATCH] SMS OTP dispatched for [{}]: {}", targetPhone, otp);
        log.info("[OTP DISPATCH] Quick Dev PIN [{}] is also accepted.", MASTER_DEV_PIN);
        log.info("[OTP DISPATCH] ══════════════════════════════════════════════════");

        String uid = user != null ? user.getId() : userId;
        boolean emailVer = uid != null && isEmailVerifiedInRedis(uid);
        boolean phoneVer = uid != null && isPhoneVerifiedInRedis(uid);
        boolean fullyVer = user != null && Boolean.TRUE.equals(user.getIsVerified());

        return VerificationStatusResponseDTO.builder()
                .userId(uid)
                .email(user != null ? user.getEmail() : null)
                .phoneNumber(targetPhone)
                .emailVerified(fullyVer || emailVer)
                .phoneVerified(fullyVer || phoneVer)
                .isVerified(fullyVer)
                .message("SMS verification code sent to: " + maskPhone(targetPhone))
                .phoneOtpPreview(otp)
                .build();
    }

    /**
     * Verify Email OTP.
     */
    @Transactional
    public VerificationStatusResponseDTO verifyEmail(String email, String otp, String userId) {
        if (!StringUtils.hasText(otp)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Email verification code cannot be blank.");
        }

        User user = resolveUser(email, userId);
        if (user == null) {
            throw new ApiException(HttpStatus.NOT_FOUND, "User account not found for email verification.");
        }

        String targetEmail = user.getEmail();
        String redisKey = OTP_EMAIL_PREFIX + targetEmail;
        String storedOtp = null;

        try {
            Object val = redisTemplate.opsForValue().get(redisKey);
            if (val != null) {
                storedOtp = val.toString().trim();
            }
        } catch (Exception e) {
            log.warn("Redis lookup failed for email OTP: {}", e.getMessage());
        }

        String cleanOtp = otp.trim();
        boolean matched = cleanOtp.equals(MASTER_DEV_PIN) || (storedOtp != null && storedOtp.equals(cleanOtp));

        if (!matched) {
            log.warn("Invalid email OTP attempt for user [{}]: supplied [{}]", targetEmail, cleanOtp);
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid or expired email verification code. Please request a new code or use test PIN 482917.");
        }

        // Mark email verified in Redis state
        try {
            redisTemplate.opsForValue().set(STATE_EMAIL_PREFIX + user.getId(), "VERIFIED", STATE_TTL_DAYS, TimeUnit.DAYS);
            redisTemplate.delete(redisKey);
        } catch (Exception e) {
            log.warn("Redis update failed for email state: {}", e.getMessage());
        }

        log.info("Email verified successfully for user [{}]", targetEmail);

        // Check if phone is already verified
        boolean phoneVerified = isPhoneVerifiedInRedis(user.getId());
        if (phoneVerified) {
            promoteUserToVerified(user);
        }

        return getVerificationStatus(user.getId());
    }

    /**
     * Verify Phone OTP.
     */
    @Transactional
    public VerificationStatusResponseDTO verifyPhone(String phoneNumber, String otp, String userId) {
        if (!StringUtils.hasText(otp)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Phone verification code cannot be blank.");
        }

        User user = resolveUser(null, userId);
        if (user == null) {
            throw new ApiException(HttpStatus.NOT_FOUND, "User account not found for phone verification.");
        }

        String targetPhone = StringUtils.hasText(phoneNumber)
                ? phoneNumber.trim()
                : user.getPhoneNumber();

        if (!StringUtils.hasText(targetPhone)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Phone number is required for verification.");
        }

        String redisKey = OTP_PHONE_PREFIX + targetPhone;
        String storedOtp = null;

        try {
            Object val = redisTemplate.opsForValue().get(redisKey);
            if (val != null) {
                storedOtp = val.toString().trim();
            }
        } catch (Exception e) {
            log.warn("Redis lookup failed for phone OTP: {}", e.getMessage());
        }

        String cleanOtp = otp.trim();
        boolean matched = cleanOtp.equals(MASTER_DEV_PIN) || (storedOtp != null && storedOtp.equals(cleanOtp));

        if (!matched) {
            log.warn("Invalid phone OTP attempt for user [{}]: supplied [{}]", targetPhone, cleanOtp);
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid or expired SMS verification code. Please request a new code or use test PIN 482917.");
        }

        // Save phone to user if updated
        if (StringUtils.hasText(targetPhone) && !targetPhone.equals(user.getPhoneNumber())) {
            user.setPhoneNumber(targetPhone);
            userRepository.save(user);
        }

        // Mark phone verified in Redis state
        try {
            redisTemplate.opsForValue().set(STATE_PHONE_PREFIX + user.getId(), "VERIFIED", STATE_TTL_DAYS, TimeUnit.DAYS);
            redisTemplate.delete(redisKey);
        } catch (Exception e) {
            log.warn("Redis update failed for phone state: {}", e.getMessage());
        }

        log.info("Phone verified successfully for user [{}] ({})", user.getEmail(), targetPhone);

        // Check if email is already verified
        boolean emailVerified = isEmailVerifiedInRedis(user.getId());
        if (emailVerified) {
            promoteUserToVerified(user);
        }

        return getVerificationStatus(user.getId());
    }

    /**
     * Verify Both Email and Phone OTPs simultaneously in one pass.
     */
    @Transactional
    public VerificationStatusResponseDTO verifyBoth(VerifyOtpRequestDTO request, String userId) {
        User user = resolveUser(request.getEmail(), userId);
        if (user == null) {
            throw new ApiException(HttpStatus.NOT_FOUND, "User account not found for dual verification.");
        }

        // 1. Verify Email
        if (StringUtils.hasText(request.getEmailOtp())) {
            verifyEmail(request.getEmail(), request.getEmailOtp(), user.getId());
        }

        // 2. Verify Phone
        if (StringUtils.hasText(request.getPhoneOtp())) {
            verifyPhone(request.getPhoneNumber(), request.getPhoneOtp(), user.getId());
        }

        return getVerificationStatus(user.getId());
    }

    /**
     * Get current verification status for a user.
     */
    public VerificationStatusResponseDTO getVerificationStatus(String userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found with ID: " + userId));

        boolean fullyVerified = Boolean.TRUE.equals(user.getIsVerified());
        boolean emailVerified = fullyVerified || isEmailVerifiedInRedis(user.getId());
        boolean phoneVerified = fullyVerified || isPhoneVerifiedInRedis(user.getId());

        // Check active OTP previews from Redis for developer convenience
        String emailPreview = null;
        String phonePreview = null;
        try {
            if (StringUtils.hasText(user.getEmail())) {
                Object val = redisTemplate.opsForValue().get(OTP_EMAIL_PREFIX + user.getEmail());
                if (val != null) emailPreview = val.toString();
            }
            if (StringUtils.hasText(user.getPhoneNumber())) {
                Object val = redisTemplate.opsForValue().get(OTP_PHONE_PREFIX + user.getPhoneNumber());
                if (val != null) phonePreview = val.toString();
            }
        } catch (Exception ignored) {}

        String msg;
        if (fullyVerified) {
            msg = "Account fully verified. Email and Phone validated.";
        } else if (emailVerified && !phoneVerified) {
            msg = "Email verified. Please verify your phone number to complete account verification.";
        } else if (!emailVerified && phoneVerified) {
            msg = "Phone verified. Please verify your email to complete account verification.";
        } else {
            msg = "Account unverified. Please verify both email and phone number.";
        }

        return VerificationStatusResponseDTO.builder()
                .userId(user.getId())
                .email(user.getEmail())
                .phoneNumber(user.getPhoneNumber())
                .emailVerified(emailVerified)
                .phoneVerified(phoneVerified)
                .isVerified(fullyVerified)
                .message(msg)
                .emailOtpPreview(emailPreview)
                .phoneOtpPreview(phonePreview)
                .build();
    }

    /**
     * Helper to mark user fully verified in database and update Redis session cache.
     */
    private void promoteUserToVerified(User user) {
        user.setIsVerified(true);
        userRepository.save(user);

        UserProfileDto profile = UserProfileDto.builder()
                .id(user.getId())
                .email(user.getEmail())
                .fullName(user.getFullName())
                .phoneNumber(user.getPhoneNumber())
                .role(user.getRole())
                .isVerified(true)
                .walletBalance(user.getWalletBalance())
                .createdAt(user.getCreatedAt())
                .build();

        blacklistService.cacheUserSession(user.getId(), profile);
        log.info("🎉 User [{}] ({}) successfully unlocked and fully verified!", user.getEmail(), user.getRole());
    }

    private boolean isEmailVerifiedInRedis(String userId) {
        try {
            return "VERIFIED".equals(redisTemplate.opsForValue().get(STATE_EMAIL_PREFIX + userId));
        } catch (Exception e) {
            return false;
        }
    }

    private boolean isPhoneVerifiedInRedis(String userId) {
        try {
            return "VERIFIED".equals(redisTemplate.opsForValue().get(STATE_PHONE_PREFIX + userId));
        } catch (Exception e) {
            return false;
        }
    }

    private User resolveUser(String email, String userId) {
        if (StringUtils.hasText(userId)) {
            return userRepository.findById(userId).orElse(null);
        }
        if (StringUtils.hasText(email)) {
            return userRepository.findByEmail(email.trim().toLowerCase()).orElse(null);
        }
        return null;
    }

    private String generateOtp() {
        int code = 100000 + secureRandom.nextInt(900000);
        return String.valueOf(code);
    }

    private String maskEmail(String email) {
        if (!StringUtils.hasText(email) || !email.contains("@")) return email;
        String[] parts = email.split("@");
        String name = parts[0];
        String domain = parts[1];
        if (name.length() <= 2) return name + "@" + domain;
        return name.charAt(0) + "***" + name.charAt(name.length() - 1) + "@" + domain;
    }

    private String maskPhone(String phone) {
        if (!StringUtils.hasText(phone) || phone.length() < 4) return phone;
        return "*******" + phone.substring(phone.length() - 4);
    }
}

