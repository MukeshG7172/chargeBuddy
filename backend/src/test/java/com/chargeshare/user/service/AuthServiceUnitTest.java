package com.chargeshare.user.service;

import com.chargeshare.security.JwtTokenProvider;
import com.chargeshare.security.TokenBlacklistService;
import com.chargeshare.user.dto.LoginRequest;
import com.chargeshare.user.entity.Role;
import com.chargeshare.user.entity.User;
import com.chargeshare.user.repository.UserRepository;
import com.chargeshare.vehicle.repository.VehicleRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceUnitTest {

    @Mock private UserRepository userRepository;
    @Mock private VehicleRepository vehicleRepository;
    @Mock private PasswordEncoder passwordEncoder;
    @Mock private JwtTokenProvider tokenProvider;
    @Mock private TokenBlacklistService blacklistService;
    @Mock private VerificationService verificationService;

    private AuthService authService;

    @BeforeEach
    void setUp() {
        authService = new AuthService(
                userRepository,
                vehicleRepository,
                passwordEncoder,
                tokenProvider,
                blacklistService,
                verificationService
        );
    }

    @Test
    @DisplayName("login throws BadCredentialsException with clear message when user is not found")
    void testLoginUserNotFound() {
        when(blacklistService.isRateLimited("missing@chargebuddy.in")).thenReturn(false);
        when(userRepository.findByEmail("missing@chargebuddy.in")).thenReturn(Optional.empty());

        LoginRequest req = LoginRequest.builder()
                .email("missing@chargebuddy.in")
                .password("SomePass123")
                .build();

        BadCredentialsException ex = assertThrows(BadCredentialsException.class, () -> authService.login(req));
        assertTrue(ex.getMessage().contains("No account found"));
    }

    @Test
    @DisplayName("login throws BadCredentialsException when password and PIN do not match")
    void testLoginWrongCredentials() {
        User user = User.builder()
                .id("u-1")
                .email("driver@chargebuddy.in")
                .passwordHash("hashed")
                .loginPin("482917")
                .role(Role.DRIVER)
                .build();

        when(blacklistService.isRateLimited("driver@chargebuddy.in")).thenReturn(false);
        when(userRepository.findByEmail("driver@chargebuddy.in")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("wrongpass", "hashed")).thenReturn(false);

        LoginRequest req = LoginRequest.builder()
                .email("driver@chargebuddy.in")
                .password("wrongpass")
                .loginPin("wrongpass")
                .build();

        BadCredentialsException ex = assertThrows(BadCredentialsException.class, () -> authService.login(req));
        assertEquals("Invalid password or login PIN", ex.getMessage());
    }
}
