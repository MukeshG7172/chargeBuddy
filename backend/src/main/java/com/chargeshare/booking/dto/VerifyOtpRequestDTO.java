package com.chargeshare.booking.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VerifyOtpRequestDTO {

    @NotBlank(message = "6-digit Handshake OTP is required")
    @Pattern(regexp = "^[0-9]{6}$", message = "Handshake OTP must be exactly 6 digits")
    private String checkinOtp;

    private String chargerId;
}

