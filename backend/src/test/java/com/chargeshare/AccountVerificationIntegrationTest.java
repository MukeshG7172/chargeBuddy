package com.chargeshare;

import com.chargeshare.booking.dto.BookingCreateRequestDTO;
import com.chargeshare.booking.service.BookingService;
import com.chargeshare.charger.dto.ChargerCreateRequestDTO;
import com.chargeshare.charger.dto.ChargerResponseDTO;
import com.chargeshare.charger.entity.PricingModel;
import com.chargeshare.vehicle.entity.ConnectorType;
import com.chargeshare.charger.service.ChargerService;
import com.chargeshare.exception.ApiException;
import com.chargeshare.security.UserPrincipal;
import com.chargeshare.user.dto.*;
import com.chargeshare.user.entity.Role;
import com.chargeshare.user.entity.User;
import com.chargeshare.user.repository.UserRepository;
import com.chargeshare.user.service.AuthService;
import com.chargeshare.user.service.VerificationService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class AccountVerificationIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private AuthService authService;

    @Autowired
    private VerificationService verificationService;

    @Autowired
    private ChargerService chargerService;

    @Autowired
    private BookingService bookingService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    @DisplayName("Verify pre-seeded demo accounts are verified")
    void testDemoAccountsAreVerified() {
        User driver = userRepository.findByEmail("driver@chargebuddy.in").orElse(null);
        assertNotNull(driver, "Demo driver must exist");
        assertTrue(Boolean.TRUE.equals(driver.getIsVerified()), "Demo driver must be verified");

        User host = userRepository.findByEmail("host@chargebuddy.in").orElse(null);
        assertNotNull(host, "Demo host must exist");
        assertTrue(Boolean.TRUE.equals(host.getIsVerified()), "Demo host must be verified");
    }

    @Test
    @DisplayName("Unverified Host cannot list charger until verified, then unlocks listing")
    void testUnverifiedHostGatingAndVerification() {
        String testEmail = "test.host." + UUID.randomUUID().toString().substring(0, 8) + "@chargebuddy.in";
        RegisterRequest registerReq = RegisterRequest.builder()
                .email(testEmail)
                .fullName("Test Host Auto")
                .phoneNumber("+919876543210")
                .role(Role.HOST)
                .password("HostPass123")
                .build();

        AuthResponse authRes = authService.register(registerReq);
        assertNotNull(authRes.getToken());
        assertFalse(Boolean.TRUE.equals(authRes.getUser().getIsVerified()), "Newly registered host must be unverified");

        ChargerCreateRequestDTO chargerReq = ChargerCreateRequestDTO.builder()
                .title("Unverified Host Charger")
                .address("Adyar, Chennai")
                .latitude(13.0012)
                .longitude(80.2565)
                .connectorType(ConnectorType.TYPE_2)
                .powerOutputKw(7.4)
                .pricePerKwh(java.math.BigDecimal.valueOf(12.5))
                .pricingModel(PricingModel.PER_KWH)
                .build();

        // 1. Attempt registering charger while unverified -> MUST fail with 403 FORBIDDEN
        ApiException ex = assertThrows(ApiException.class, () -> chargerService.registerCharger(chargerReq, testEmail));
        assertEquals(HttpStatus.FORBIDDEN, ex.getStatus(), "Unverified host must receive 403 Forbidden");
        assertTrue(ex.getMessage().contains("verification required"), "Error message must state verification required");

        // 2. Perform Dual Verification (Email + Phone)
        VerifyOtpRequestDTO verifyReq = VerifyOtpRequestDTO.builder()
                .email(testEmail)
                .phoneNumber("+919876543210")
                .emailOtp("482917")
                .phoneOtp("482917")
                .build();

        VerificationStatusResponseDTO verRes = verificationService.verifyBoth(verifyReq, authRes.getUser().getId());
        assertTrue(verRes.getIsVerified(), "Host must now be fully verified");
        assertTrue(verRes.getEmailVerified(), "Email must be verified");
        assertTrue(verRes.getPhoneVerified(), "Phone must be verified");

        // 3. Register charger now -> MUST SUCCEED
        ChargerResponseDTO created = chargerService.registerCharger(chargerReq, testEmail);
        assertNotNull(created.getId());
        assertEquals("Unverified Host Charger", created.getTitle());
    }

    @Test
    @DisplayName("Unverified Driver cannot book charger until verified, then unlocks booking")
    void testUnverifiedDriverGatingAndVerification() {
        String testEmail = "test.driver." + UUID.randomUUID().toString().substring(0, 8) + "@chargebuddy.in";
        RegisterRequest registerReq = RegisterRequest.builder()
                .email(testEmail)
                .fullName("Test Driver Auto")
                .phoneNumber("+919123456789")
                .role(Role.DRIVER)
                .password("DriverPass123")
                .vehicleMakeModel("MG ZS EV")
                .build();

        AuthResponse authRes = authService.register(registerReq);
        assertNotNull(authRes.getToken());
        assertFalse(Boolean.TRUE.equals(authRes.getUser().getIsVerified()), "Newly registered driver must be unverified");

        UserPrincipal driverPrincipal = UserPrincipal.builder()
                .id(authRes.getUser().getId())
                .email(testEmail)
                .fullName("Test Driver Auto")
                .role(Role.DRIVER)
                .build();

        // Get an existing charger
        List<ChargerResponseDTO> nearby = chargerService.findNearbyChargers(13.0850, 80.2101, 20.0, null, null, null);
        assertFalse(nearby.isEmpty(), "At least one charger must exist");
        String chargerId = nearby.get(0).getId();

        LocalDateTime start = LocalDateTime.now().plusDays(2).withHour(14).withMinute(0).withSecond(0).withNano(0);
        LocalDateTime end = start.plusHours(2);

        BookingCreateRequestDTO bookingReq = BookingCreateRequestDTO.builder()
                .chargerId(chargerId)
                .startTime(start)
                .endTime(end)
                .build();

        // 1. Attempt booking while unverified -> MUST fail with 403 FORBIDDEN
        ApiException ex = assertThrows(ApiException.class, () -> bookingService.createBooking(driverPrincipal, bookingReq));
        assertEquals(HttpStatus.FORBIDDEN, ex.getStatus(), "Unverified driver must receive 403 Forbidden");
        assertTrue(ex.getMessage().contains("verification required"), "Error message must state verification required");

        // 2. Step-by-step OTP verification:
        // A. Send Email OTP
        VerificationStatusResponseDTO emailOtpRes = verificationService.sendEmailOtp(testEmail, authRes.getUser().getId());
        assertNotNull(emailOtpRes.getEmailOtpPreview());

        // B. Verify Email with wrong OTP -> Fail
        assertThrows(ApiException.class, () -> verificationService.verifyEmail(testEmail, "000000", authRes.getUser().getId()));

        // C. Verify Email with correct OTP
        VerificationStatusResponseDTO emailVerifiedRes = verificationService.verifyEmail(testEmail, emailOtpRes.getEmailOtpPreview(), authRes.getUser().getId());
        assertTrue(emailVerifiedRes.getEmailVerified());
        assertFalse(emailVerifiedRes.getIsVerified(), "Still not fully verified because phone is pending");

        // D. Send Phone OTP & Verify Phone with test PIN 482917
        VerificationStatusResponseDTO phoneVerifiedRes = verificationService.verifyPhone("+919123456789", "482917", authRes.getUser().getId());
        assertTrue(phoneVerifiedRes.getPhoneVerified());
        assertTrue(phoneVerifiedRes.getIsVerified(), "Driver must now be fully verified because both email and phone are confirmed!");

        // 3. User in database should now be isVerified == true
        User updated = userRepository.findById(authRes.getUser().getId()).orElseThrow();
        assertTrue(Boolean.TRUE.equals(updated.getIsVerified()));
    }

    @Test
    @DisplayName("Verification Controller Endpoints (HTTP API Testing)")
    void testVerificationControllerApi() throws Exception {
        String testEmail = "test.api." + UUID.randomUUID().toString().substring(0, 8) + "@chargebuddy.in";
        RegisterRequest registerReq = RegisterRequest.builder()
                .email(testEmail)
                .fullName("API Test User")
                .phoneNumber("+919988776655")
                .role(Role.DRIVER)
                .password("Password123")
                .build();

        AuthResponse authRes = authService.register(registerReq);
        String token = authRes.getToken();

        // 1. Send Email OTP via API
        SendOtpRequestDTO sendEmailReq = SendOtpRequestDTO.builder().email(testEmail).build();
        mockMvc.perform(post("/api/v1/verification/send-email-otp")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(sendEmailReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.email").value(testEmail))
                .andExpect(jsonPath("$.data.emailOtpPreview").isNotEmpty());

        // 2. Check status via API
        mockMvc.perform(get("/api/v1/verification/status")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.isVerified").value(false));

        // 3. Verify Both via API
        VerifyOtpRequestDTO verifyBothReq = VerifyOtpRequestDTO.builder()
                .email(testEmail)
                .phoneNumber("+919988776655")
                .emailOtp("482917")
                .phoneOtp("482917")
                .build();

        mockMvc.perform(post("/api/v1/verification/verify-both")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(verifyBothReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.isVerified").value(true))
                .andExpect(jsonPath("$.data.emailVerified").value(true))
                .andExpect(jsonPath("$.data.phoneVerified").value(true));
    }
}
