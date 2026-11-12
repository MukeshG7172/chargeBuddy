package com.chargeshare.session.dto;

import com.chargeshare.session.entity.SessionStatus;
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
public class StopSessionResponseDTO implements Serializable {
    private String sessionId;
    private String bookingId;
    private SessionStatus sessionStatus;
    private Double totalEnergyKwh;
    private BigDecimal finalAmount;
    private LocalDateTime actualStartTime;
    private LocalDateTime actualEndTime;
    private Long durationMinutes;
    private Double initialSocPercent;
    private Double finalSocPercent;
    private String message;
}

