package com.chargeshare.user.dto;

import com.chargeshare.user.entity.Role;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.io.Serializable;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserProfileDto implements Serializable {
    private static final long serialVersionUID = 1L;

    private String id;
    private String email;
    private String fullName;
    private String phoneNumber;
    private Role role;
    private Boolean isVerified;
    private BigDecimal walletBalance;
    private LocalDateTime createdAt;
}

