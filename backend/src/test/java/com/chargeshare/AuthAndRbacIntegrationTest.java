package com.chargeshare;

import com.chargeshare.user.dto.AuthResponse;
import com.chargeshare.user.dto.LoginRequest;
import com.chargeshare.user.dto.RegisterRequest;
import com.chargeshare.user.entity.Role;
import com.chargeshare.user.service.AuthService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class AuthAndRbacIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private AuthService authService;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    @DisplayName("Verify login with PIN (Charge Buddy Quick PIN e.g. 482917)")
    void testLoginWithQuickPin() throws Exception {
        LoginRequest request = LoginRequest.builder()
                .email("driver@chargebuddy.in")
                .loginPin("482917")
                .build();

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.token").isNotEmpty())
                .andExpect(jsonPath("$.data.user.role").value("DRIVER"))
                .andExpect(jsonPath("$.data.user.email").value("driver@chargebuddy.in"));
    }

    @Test
    @DisplayName("Verify login failure with incorrect PIN")
    void testLoginWithInvalidPin() throws Exception {
        LoginRequest request = LoginRequest.builder()
                .email("driver@chargebuddy.in")
                .loginPin("000000")
                .build();

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.success").value(false));
    }

    @Test
    @DisplayName("Verify user registration with vehicle profile")
    void testRegisterNewUser() throws Exception {
        String testEmail = "testuser_" + System.currentTimeMillis() + "@chargebuddy.in";
        RegisterRequest request = RegisterRequest.builder()
                .email(testEmail)
                .password("SecurePass123")
                .fullName("Test EV Driver")
                .role(Role.DRIVER)
                .loginPin("123456")
                .vehicleMakeModel("Tata Nexon EV Prime")
                .build();

        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.token").isNotEmpty())
                .andExpect(jsonPath("$.data.user.email").value(testEmail));
    }

    @Test
    @DisplayName("Verify RBAC: Driver can access Driver endpoint, but Forbidden on Host endpoint")
    void testRbacDriverAccessControl() throws Exception {
        AuthResponse driverAuth = authService.login(LoginRequest.builder()
                .email("driver@chargebuddy.in")
                .loginPin("482917")
                .build());

        String driverToken = "Bearer " + driverAuth.getToken();

        // 1. Driver accesses Driver endpoint -> 200 OK
        mockMvc.perform(get("/api/v1/driver/test")
                        .header("Authorization", driverToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));

        // 2. Driver accesses Host endpoint -> 403 Forbidden!
        mockMvc.perform(get("/api/v1/host/test")
                        .header("Authorization", driverToken))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    @DisplayName("Verify RBAC: Host can access Host endpoint, but Forbidden on Driver endpoint")
    void testRbacHostAccessControl() throws Exception {
        AuthResponse hostAuth = authService.login(LoginRequest.builder()
                .email("host@chargebuddy.in")
                .loginPin("482917")
                .build());

        String hostToken = "Bearer " + hostAuth.getToken();

        // 1. Host accesses Host endpoint -> 200 OK
        mockMvc.perform(get("/api/v1/host/test")
                        .header("Authorization", hostToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));

        // 2. Host accesses Driver endpoint -> 403 Forbidden!
        mockMvc.perform(get("/api/v1/driver/test")
                        .header("Authorization", hostToken))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    @DisplayName("Verify Redis Token Revocation (Logout blacklist)")
    void testLogoutRevocationInRedis() throws Exception {
        AuthResponse auth = authService.login(LoginRequest.builder()
                .email("fleet@ups-chennai.com")
                .loginPin("992041")
                .build());

        String token = "Bearer " + auth.getToken();

        // Verify valid before logout
        mockMvc.perform(get("/api/v1/auth/me")
                        .header("Authorization", token))
                .andExpect(status().isOk());

        // Perform logout
        mockMvc.perform(post("/api/v1/auth/logout")
                        .header("Authorization", token))
                .andExpect(status().isOk());

        // Subsequent request with blacklisted token is rejected!
        mockMvc.perform(get("/api/v1/auth/me")
                        .header("Authorization", token))
                .andExpect(status().isUnauthorized());
    }
}

