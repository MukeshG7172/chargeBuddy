package com.chargeshare.payment.dto;

import com.chargeshare.payment.entity.PaymentMethod;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class InitiatePaymentRequestDTO {
    private String sessionId;
    private String bookingId;
    private PaymentMethod paymentMethod;
    private String callbackUrl;
}

