package com.chargeshare.session.dto;

import com.chargeshare.session.entity.SessionStatus;
import com.chargeshare.vehicle.entity.ConnectorType;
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
public class SessionTelemetryDTO implements Serializable {
    private String id;
    private String bookingId;
    private SessionStatus sessionStatus;

    // Time metrics
    private LocalDateTime actualStartTime;
    private LocalDateTime actualEndTime;
    private Long elapsedSeconds;
    private Long remainingMinutes;

    // Battery & Energy Telemetry
    private Double initialSocPercent;
    private Double currentSocPercent;
    private Double targetSocPercent;
    private Double energyDeliveredKwh;
    private Double currentPowerKw;
    private Double voltageV;
    private Double currentAmps;
    private Double temperatureCelsius;

    // Cost & Billing
    private BigDecimal currentCost;
    private BigDecimal pricePerKwh;
    private BigDecimal pricePerHour;

    // Station details
    private String chargerId;
    private String chargerTitle;
    private String chargerAddress;
    private Double chargerRatedKw;
    private ConnectorType connectorType;

    // Driver & Vehicle details
    private String driverId;
    private String driverName;
    private String vehicleModel;
    private String vehicleRegNumber;
    private Double batteryCapacityKwh;

    // Host details
    private String hostId;
    private String hostName;
    private String hostPhone;

    // Passcode for reference
    private String checkinOtp;
}

