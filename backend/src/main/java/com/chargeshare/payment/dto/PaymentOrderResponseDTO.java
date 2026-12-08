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
public class PaymentOrderResponseDTO implements Serializable {
    private String paymentId;
    private String orderId;
    private String razorpayKeyId;
    private String sessionId;
    private String bookingId;
    private BigDecimal amount;
    private String currency;
    private PaymentStatus status;
    private PaymentMethod method;

    // UPI & Razorpay QR / Hosted Checkout details
    private String upiId;
    private String upiUri;
    private String payeeName;
    private String razorpayQrId;
    private String razorpayQrImageUrl;
    private String qrPayload;
    private String razorpayPaymentLinkId;
    private String razorpayCheckoutUrl;

    // Session & breakdown metadata
    private String chargerTitle;
    private String chargerAddress;
    private Double energyDeliveredKwh;
    private BigDecimal energyCharges;
    private BigDecimal platformFee;
    private BigDecimal taxAmount;

    private LocalDateTime createdAt;
}

