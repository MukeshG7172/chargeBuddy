package com.chargeshare.payment.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VerifyPaymentRequestDTO {
    private String paymentId;
    private String orderId;
    private String razorpayPaymentId;
    private String razorpaySignature;
    private Boolean simulateSuccess;
}

