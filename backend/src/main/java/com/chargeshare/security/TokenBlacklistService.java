package com.chargeshare.security;

import com.chargeshare.user.dto.UserProfileDto;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.concurrent.TimeUnit;

@Slf4j
@Service
@RequiredArgsConstructor
public class TokenBlacklistService {

    private final StringRedisTemplate stringRedisTemplate;
    private final ObjectMapper objectMapper;

    private static final String BLACKLIST_PREFIX = "token:blacklist:";
    private static final String USER_SESSION_PREFIX = "user:session:";
    private static final String RATE_LIMIT_PREFIX = "rate:login:";

    /**
     * Atomically increments the rate-limit counter and sets the TTL on first hit,
     * eliminating the race condition where an INCR without EXPIRE leaves a permanent lockout key.
     */
    private static final DefaultRedisScript<Long> RATE_LIMIT_SCRIPT = new DefaultRedisScript<>(
            "local current = redis.call('INCR', KEYS[1]) " +
            "if current == 1 then redis.call('EXPIRE', KEYS[1], tonumber(ARGV[1])) end " +
            "return current",
            Long.class
    );

    public void blacklistToken(String jti, long expirationMs) {
        if (jti == null || expirationMs <= 0) return;
        try {
            stringRedisTemplate.opsForValue().set(
                    BLACKLIST_PREFIX + jti,
                    "revoked",
                    expirationMs,
                    TimeUnit.MILLISECONDS
            );
            log.info("Token jti [{}] blacklisted for {} ms", jti, expirationMs);
        } catch (Exception e) {
            log.warn("Redis unavailable, failed to blacklist token: {}", e.getMessage());
        }
    }

    public boolean isTokenBlacklisted(String jti) {
        if (jti == null) return false;
        try {
            return Boolean.TRUE.equals(stringRedisTemplate.hasKey(BLACKLIST_PREFIX + jti));
        } catch (Exception e) {
            log.warn("Redis unavailable while checking token blacklist: {}", e.getMessage());
            return false;
        }
    }

    public void cacheUserSession(String userId, UserProfileDto userProfile) {
        if (userId == null || userProfile == null) return;
        try {
            String json = objectMapper.writeValueAsString(userProfile);
            stringRedisTemplate.opsForValue().set(
                    USER_SESSION_PREFIX + userId,
                    json,
                    1,
                    TimeUnit.HOURS
            );
        } catch (Exception e) {
            log.warn("Redis unavailable while caching user session: {}", e.getMessage());
        }
    }

    public UserProfileDto getCachedUserSession(String userId) {
        if (userId == null) return null;
        try {
            String json = stringRedisTemplate.opsForValue().get(USER_SESSION_PREFIX + userId);
            if (json != null && !json.isBlank()) {
                return objectMapper.readValue(json, UserProfileDto.class);
            }
        } catch (Exception e) {
            log.warn("Redis unavailable while reading user session: {}", e.getMessage());
        }
        return null;
    }

    public void evictUserSession(String userId) {
        if (userId == null) return;
        try {
            stringRedisTemplate.delete(USER_SESSION_PREFIX + userId);
        } catch (Exception e) {
            log.warn("Redis unavailable while evicting user session: {}", e.getMessage());
        }
    }

    // Rate Limiting: Max 5 failed attempts per minute per key
    public boolean isRateLimited(String key) {
        try {
            String redisKey = RATE_LIMIT_PREFIX + key;
            Long count = stringRedisTemplate.execute(RATE_LIMIT_SCRIPT, List.of(redisKey), "60");
            return count != null && count > 5;
        } catch (Exception e) {
            log.warn("Redis rate-limiter unavailable: {}", e.getMessage());
            return false;
        }
    }

    public void clearRateLimit(String key) {
        try {
            stringRedisTemplate.delete(RATE_LIMIT_PREFIX + key);
        } catch (Exception e) {
            log.warn("Failed to clear rate limit key: {}", e.getMessage());
        }
    }
}

