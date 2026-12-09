package com.chargeshare.user.service;

import com.chargeshare.exception.ApiException;
import com.chargeshare.notification.service.EmailService;
import com.chargeshare.security.TokenBlacklistService;
import com.chargeshare.user.dto.VerificationStatusResponseDTO;
import com.chargeshare.user.entity.Role;
import com.chargeshare.user.entity.User;
import com.chargeshare.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.redis.core.StringRedisTemplate;

import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class VerificationServiceUnitTest {

    @Mock private UserRepository userRepository;
    @Mock private StringRedisTemplate stringRedisTemplate;
    @Mock private TokenBlacklistService blacklistService;
    @Mock private EmailService emailService;

    private VerificationService verificationService;
    private User user;

    @BeforeEach
    void setUp() {
        verificationService = new VerificationService(userRepository, stringRedisTemplate, blacklistService, emailService);
        user = User.builder()
                .id("usr-1")
                .email("driver@chargebuddy.in")
                .fullName("Test Driver")
                .role(Role.DRIVER)
                .isVerified(false)
                .walletBalance(BigDecimal.ZERO)
                .build();
    }

    @Test
    void sendAndVerifyEmailOtpViaSmtpHidesPreviewAndVerifiesAccount() {
        when(userRepository.findById("usr-1")).thenReturn(Optional.of(user));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));
        when(stringRedisTemplate.opsForValue()).thenThrow(new RuntimeException("Redis offline"));
        when(emailService.isSmtpConfigured()).thenReturn(true);

        var otpCaptor = org.mockito.ArgumentCaptor.forClass(String.class);
        when(emailService.sendOtpEmail(eq("driver@chargebuddy.in"), any(), eq("Test Driver"))).thenReturn(true);
        VerificationStatusResponseDTO sent = verificationService.sendEmailOtp("driver@chargebuddy.in", "usr-1");

        verify(emailService).sendOtpEmail(eq("driver@chargebuddy.in"), otpCaptor.capture(), eq("Test Driver"));
        assertNull(sent.getEmailOtpPreview(), "OTP preview must stay hidden when SMTP is configured");
        assertFalse(sent.getIsVerified());

        String dispatchedOtp = otpCaptor.getValue();
        assertTrue(dispatchedOtp.matches("\\d{6}"));

        assertThrows(ApiException.class,
                () -> verificationService.verifyEmail("driver@chargebuddy.in", "000000", "usr-1"));

        VerificationStatusResponseDTO verified = verificationService.verifyEmail("driver@chargebuddy.in", dispatchedOtp, "usr-1");
        assertTrue(verified.getEmailVerified());
        assertTrue(verified.getIsVerified());
        assertTrue(user.getIsVerified());
        verify(blacklistService).cacheUserSession(eq("usr-1"), any());
    }

    @Test
    void preRegistrationEmailVerificationUnlocksSignupAsVerified() {
        when(userRepository.findByEmail("new.host@chargebuddy.in")).thenReturn(Optional.empty());
        when(stringRedisTemplate.opsForValue()).thenThrow(new RuntimeException("Redis offline"));
        when(emailService.isSmtpConfigured()).thenReturn(true);

        var otpCaptor = org.mockito.ArgumentCaptor.forClass(String.class);
        when(emailService.sendOtpEmail(eq("new.host@chargebuddy.in"), any(), isNull())).thenReturn(true);
        VerificationStatusResponseDTO sent = verificationService.sendEmailOtp("new.host@chargebuddy.in", null);
        verify(emailService).sendOtpEmail(eq("new.host@chargebuddy.in"), otpCaptor.capture(), isNull());
        assertNull(sent.getEmailOtpPreview());

        VerificationStatusResponseDTO verified = verificationService.verifyEmail("new.host@chargebuddy.in", otpCaptor.getValue(), null);
        assertTrue(verified.getEmailVerified());
        assertTrue(verified.getIsVerified());

        assertTrue(verificationService.consumePreRegisteredEmailVerified("new.host@chargebuddy.in"));
        assertFalse(verificationService.consumePreRegisteredEmailVerified("new.host@chargebuddy.in"));
    }

    @Test
    void sendEmailOtpThrowsBadGatewayWhenSmtpDeliveryFails() {
        when(userRepository.findByEmail("new.host@chargebuddy.in")).thenReturn(Optional.empty());
        when(stringRedisTemplate.opsForValue()).thenThrow(new RuntimeException("Redis offline"));
        when(emailService.isSmtpConfigured()).thenReturn(true);
        when(emailService.sendOtpEmail(eq("new.host@chargebuddy.in"), any(), isNull())).thenReturn(false);

        ApiException ex = assertThrows(ApiException.class,
                () -> verificationService.sendEmailOtp("new.host@chargebuddy.in", null));
        assertEquals(org.springframework.http.HttpStatus.BAD_GATEWAY, ex.getStatus());
    }
}
