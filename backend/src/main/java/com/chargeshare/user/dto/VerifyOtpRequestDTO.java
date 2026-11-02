package com.chargeshare.user.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VerifyOtpRequestDTO {
    private String email;
    private String phoneNumber;
    private String emailOtp;
    private String phoneOtp;
    /**
     * Channel: "EMAIL", "PHONE", or "BOTH"
     */
    private String channel;
}

