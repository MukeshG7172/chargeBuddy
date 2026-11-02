package com.chargeshare.user.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.io.Serializable;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VerificationStatusResponseDTO implements Serializable {
    private static final long serialVersionUID = 1L;

    private String userId;
    private String email;
    private String phoneNumber;
    private Boolean emailVerified;
    private Boolean phoneVerified;
    private Boolean isVerified;
    private String message;

    // Dev preview helpers for sandbox/demo testing
    private String emailOtpPreview;
    private String phoneOtpPreview;
}

