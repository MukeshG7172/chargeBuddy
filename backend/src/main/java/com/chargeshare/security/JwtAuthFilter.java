package com.chargeshare.security;

import com.chargeshare.user.dto.UserProfileDto;
import com.chargeshare.user.repository.UserRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
public class JwtAuthFilter extends OncePerRequestFilter {

    private final JwtTokenProvider tokenProvider;
    private final TokenBlacklistService blacklistService;
    private final UserRepository userRepository;

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain) throws ServletException, IOException {

        try {
            String jwt = getJwtFromRequest(request);

            if (StringUtils.hasText(jwt) && tokenProvider.validateToken(jwt)) {
                String jti = tokenProvider.getJtiFromToken(jwt);

                // Check Redis revocation blacklist
                if (!blacklistService.isTokenBlacklisted(jti)) {
                    String userId = tokenProvider.getUserIdFromToken(jwt);
                    String role = tokenProvider.getRoleFromToken(jwt);

                    // Check Redis session cache first
                    UserProfileDto cachedProfile = blacklistService.getCachedUserSession(userId);
                    
                    if (cachedProfile == null) {
                        // Cache miss: verify user exists in database and update Redis cache
                        userRepository.findById(userId).ifPresent(user -> {
                            UserProfileDto profile = UserProfileDto.builder()
                                    .id(user.getId())
                                    .email(user.getEmail())
                                    .fullName(user.getFullName())
                                    .phoneNumber(user.getPhoneNumber())
                                    .role(user.getRole())
                                    .isVerified(user.getIsVerified())
                                    .walletBalance(user.getWalletBalance())
                                    .createdAt(user.getCreatedAt())
                                    .build();
                            blacklistService.cacheUserSession(userId, profile);
                        });
                    }

                    if (!role.startsWith("ROLE_")) {
                        role = "ROLE_" + role;
                    }

                    String email = tokenProvider.getEmailFromToken(jwt);
                    String fullName = tokenProvider.getClaims(jwt).get("fullName", String.class);
                    List<SimpleGrantedAuthority> authorities = List.of(new SimpleGrantedAuthority(role));

                    String rawRole = role.replace("ROLE_", "");
                    com.chargeshare.user.entity.Role roleEnum = null;
                    try {
                        roleEnum = com.chargeshare.user.entity.Role.valueOf(rawRole);
                    } catch (Exception ignored) {}

                    UserPrincipal principal = UserPrincipal.builder()
                            .id(userId)
                            .email(email)
                            .fullName(fullName)
                            .password("")
                            .role(roleEnum)
                            .authorities(authorities)
                            .build();

                    UsernamePasswordAuthenticationToken authentication =
                            new UsernamePasswordAuthenticationToken(principal, null, authorities);
                    authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));

                    SecurityContextHolder.getContext().setAuthentication(authentication);
                } else {
                    log.debug("Token [{}] has been revoked/blacklisted", jti);
                }
            }
        } catch (Exception ex) {
            log.error("Could not set user authentication in security context", ex);
        }

        filterChain.doFilter(request, response);
    }

    private String getJwtFromRequest(HttpServletRequest request) {
        String bearerToken = request.getHeader("Authorization");
        if (StringUtils.hasText(bearerToken) && bearerToken.startsWith("Bearer ")) {
            return bearerToken.substring(7);
        }
        return null;
    }
}

