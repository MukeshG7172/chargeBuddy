package com.chargeshare.charger.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class HostDashboardDTO {
    private long totalChargers;
    private long activeChargers;
    private long totalBookings;
    private BigDecimal totalEarnings;
    private List<ChargerResponseDTO> chargers;
}

