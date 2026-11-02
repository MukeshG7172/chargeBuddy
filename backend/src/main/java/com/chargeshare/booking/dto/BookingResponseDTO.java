package com.chargeshare.booking.dto;

import com.chargeshare.booking.entity.BookingStatus;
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
public class BookingResponseDTO implements Serializable {
    private String id;

    // Driver details
    private String driverId;
    private String driverName;
    private String driverEmail;
    private String driverPhone;

    // Host details
    private String hostId;
    private String hostName;
    private String hostPhone;

    // Charger details
    private String chargerId;
    private String chargerTitle;
    private String chargerAddress;
    private Double powerOutputKw;
    private ConnectorType connectorType;

    // Vehicle details
    private String vehicleId;
    private String vehicleMakeModel;
    private String vehicleRegNumber;

    // Reservation details
    private LocalDateTime startTime;
    private LocalDateTime endTime;
    private BookingStatus status;
    private BigDecimal estimatedCost;
    private BigDecimal finalCost;
    private String checkinOtp;
    private Boolean isCheckedIn;
    private LocalDateTime createdAt;
}

