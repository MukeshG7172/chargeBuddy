package com.chargeshare.booking.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VerifyOtpResponseDTO {
    private boolean success;
    private String bookingId;
    private String sessionId;
    private String driverName;
    private String vehicleModel;
    private String chargerTitle;
    private LocalDateTime startTime;
    private LocalDateTime endTime;
    private String message;
}

