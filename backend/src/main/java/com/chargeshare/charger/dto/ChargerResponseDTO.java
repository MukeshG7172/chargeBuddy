package com.chargeshare.charger.dto;

import com.chargeshare.charger.entity.ChargerStatus;
import com.chargeshare.charger.entity.PricingModel;
import com.chargeshare.vehicle.entity.ConnectorType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.io.Serializable;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ChargerResponseDTO implements Serializable {
    private String id;
    private String hostId;
    private String hostName;
    private String hostEmail;
    private String hostPhone;
    private String title;
    private String address;
    private Double latitude;
    private Double longitude;
    private ConnectorType connectorType;
    private Double powerOutputKw;
    private BigDecimal pricePerHour;
    private BigDecimal pricePerKwh;
    private PricingModel pricingModel;
    private ChargerStatus status;
    private String accessInstructions;
    private Double distanceKm;
    private List<AvailabilitySlotDTO> availabilitySlots;
    private List<QuietHoursDTO> quietHours;
    private LocalDateTime createdAt;
}

