package com.chargeshare.user.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SendOtpRequestDTO {
    private String email;
    private String phoneNumber;
    /**
     * Channel: "EMAIL", "PHONE", or "BOTH"
     */
    private String channel;
}

