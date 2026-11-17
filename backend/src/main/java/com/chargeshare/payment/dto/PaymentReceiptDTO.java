package com.chargeshare.payment.dto;

import com.chargeshare.payment.entity.PaymentMethod;
import com.chargeshare.payment.entity.PaymentStatus;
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
public class PaymentReceiptDTO implements Serializable {
    private String paymentId;
    private String transactionReference;
    private String bookingId;
    private String sessionId;
    private PaymentStatus status;
    private PaymentMethod method;

    // Financial breakdown
    private BigDecimal totalAmount;
    private BigDecimal energyCharges;
    private BigDecimal platformFee;
    private BigDecimal taxes;
    private BigDecimal hostEarnings;

    // Energy metrics
    private Double energyDeliveredKwh;
    private Long durationMinutes;

    // Station & vehicle details
    private String chargerTitle;
    private String chargerAddress;
    private String vehicleModel;
    private String vehicleRegNumber;

    // Parties
    private String driverName;
    private String hostName;
    private String hostVpa;

    private LocalDateTime completedAt;
}

