package com.chargeshare.payment.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.io.Serializable;
import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class HostWalletSummaryDTO implements Serializable {
    private String hostId;
    private String hostName;
    private String hostEmail;
    private String upiVpa;
    private BigDecimal walletBalance;
    private BigDecimal lifetimeEarnings;
    private Long totalSettledSessions;
    private List<PaymentReceiptDTO> recentSettlements;
}

