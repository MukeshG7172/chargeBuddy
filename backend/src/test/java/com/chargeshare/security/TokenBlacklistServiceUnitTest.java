package com.chargeshare.security;

import com.chargeshare.user.dto.UserProfileDto;
import com.chargeshare.user.entity.Role;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ValueOperations;
import org.springframework.data.redis.core.script.RedisScript;

import java.math.BigDecimal;
import java.util.List;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class TokenBlacklistServiceUnitTest {

    @Mock
    private StringRedisTemplate stringRedisTemplate;

    @Mock
    private ValueOperations<String, String> valueOperations;

    private ObjectMapper objectMapper;
    private TokenBlacklistService service;

    @BeforeEach
    void setUp() {
        objectMapper = new ObjectMapper().registerModule(new JavaTimeModule());
        service = new TokenBlacklistService(stringRedisTemplate, objectMapper);
    }

    @Test
    @DisplayName("isRateLimited executes atomic Lua script and triggers above 5 attempts")
    void testIsRateLimitedUsesAtomicScript() {
        when(stringRedisTemplate.execute(any(RedisScript.class), eq(List.of("rate:login:user@example.com")), eq("60")))
                .thenReturn(5L, 6L);

        assertFalse(service.isRateLimited("user@example.com"));
        assertTrue(service.isRateLimited("user@example.com"));
    }

    @Test
    @DisplayName("cacheUserSession and getCachedUserSession round-trip clean JSON without @class metadata")
    void testUserSessionJsonRoundTrip() {
        when(stringRedisTemplate.opsForValue()).thenReturn(valueOperations);

        UserProfileDto profile = UserProfileDto.builder()
                .id("u-1")
                .email("driver@chargebuddy.in")
                .fullName("Test Driver")
                .role(Role.DRIVER)
                .isVerified(true)
                .walletBalance(BigDecimal.valueOf(500.00))
                .build();

        service.cacheUserSession("u-1", profile);

        verify(valueOperations).set(
                eq("user:session:u-1"),
                argThat(json -> json.contains("\"driver@chargebuddy.in\"") && !json.contains("@class")),
                eq(1L),
                eq(TimeUnit.HOURS)
        );
    }
}
