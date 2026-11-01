package com.chargeshare.security;

import com.chargeshare.user.dto.UserProfileDto;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;

import java.util.concurrent.TimeUnit;

@Slf4j
@Service
@RequiredArgsConstructor
public class TokenBlacklistService {

    private final RedisTemplate<String, Object> redisTemplate;

    private static final String BLACKLIST_PREFIX = "token:blacklist:";
    private static final String USER_SESSION_PREFIX = "user:session:";
    private static final String RATE_LIMIT_PREFIX = "rate:login:";

    public void blacklistToken(String jti, long expirationMs) {
        if (jti == null || expirationMs <= 0) return;
        try {
            redisTemplate.opsForValue().set(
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
            return Boolean.TRUE.equals(redisTemplate.hasKey(BLACKLIST_PREFIX + jti));
        } catch (Exception e) {
            log.warn("Redis unavailable while checking token blacklist: {}", e.getMessage());
            return false;
        }
    }

    public void cacheUserSession(String userId, UserProfileDto userProfile) {
        if (userId == null || userProfile == null) return;
        try {
            redisTemplate.opsForValue().set(
                    USER_SESSION_PREFIX + userId,
                    userProfile,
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
            Object obj = redisTemplate.opsForValue().get(USER_SESSION_PREFIX + userId);
            if (obj instanceof UserProfileDto profile) {
                return profile;
            }
        } catch (Exception e) {
            log.warn("Redis unavailable while reading user session: {}", e.getMessage());
        }
        return null;
    }

    public void evictUserSession(String userId) {
        if (userId == null) return;
        try {
            redisTemplate.delete(USER_SESSION_PREFIX + userId);
        } catch (Exception e) {
            log.warn("Redis unavailable while evicting user session: {}", e.getMessage());
        }
    }

    // Rate Limiting: Max 5 failed attempts per minute per key
    public boolean isRateLimited(String key) {
        try {
            String redisKey = RATE_LIMIT_PREFIX + key;
            Long count = redisTemplate.opsForValue().increment(redisKey);
            if (count != null && count == 1) {
                redisTemplate.expire(redisKey, 1, TimeUnit.MINUTES);
            }
            return count != null && count > 5;
        } catch (Exception e) {
            log.warn("Redis rate-limiter unavailable: {}", e.getMessage());
            return false;
        }
    }

    public void clearRateLimit(String key) {
        try {
            redisTemplate.delete(RATE_LIMIT_PREFIX + key);
        } catch (Exception e) {
            log.warn("Failed to clear rate limit key: {}", e.getMessage());
        }
    }
}

