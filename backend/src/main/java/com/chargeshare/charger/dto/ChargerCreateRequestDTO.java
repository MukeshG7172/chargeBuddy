package com.chargeshare.charger.dto;

import com.chargeshare.charger.entity.PricingModel;
import com.chargeshare.vehicle.entity.ConnectorType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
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
public class ChargerCreateRequestDTO {

    @NotBlank(message = "Title is required")
    private String title;

    @NotBlank(message = "Address is required")
    private String address;

    @NotNull(message = "Latitude is required")
    private Double latitude;

    @NotNull(message = "Longitude is required")
    private Double longitude;

    @NotNull(message = "Connector type is required")
    private ConnectorType connectorType;

    @NotNull(message = "Power output (kW) is required")
    @Positive(message = "Power output must be greater than 0")
    @com.fasterxml.jackson.annotation.JsonAlias({"powerOutputKw", "powerRating", "powerOutput"})
    private Double powerOutputKw;

    private BigDecimal pricePerHour;

    private BigDecimal pricePerKwh;

    @Builder.Default
    private PricingModel pricingModel = PricingModel.PER_KWH;

    private String accessInstructions;

    @Builder.Default
    private String checkinPasscode = "2026";

    @com.fasterxml.jackson.annotation.JsonAlias({"slots", "availabilitySlots"})
    private List<AvailabilitySlotDTO> slots;

    @com.fasterxml.jackson.annotation.JsonAlias({"quietHours", "quiet_hours"})
    private List<QuietHoursDTO> quietHours;
}

