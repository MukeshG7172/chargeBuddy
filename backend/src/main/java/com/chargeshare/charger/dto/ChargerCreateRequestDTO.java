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
    @com.fasterxml.jackson.annotation.JsonAlias({"title", "name", "chargerName"})
    private String title;

    @NotBlank(message = "Address is required")
    @com.fasterxml.jackson.annotation.JsonAlias({"address", "location"})
    private String address;

    @NotNull(message = "Latitude is required")
    @com.fasterxml.jackson.annotation.JsonAlias({"latitude", "lat"})
    private Double latitude;

    @NotNull(message = "Longitude is required")
    @com.fasterxml.jackson.annotation.JsonAlias({"longitude", "lng", "lon"})
    private Double longitude;

    @NotNull(message = "Connector type is required")
    @com.fasterxml.jackson.annotation.JsonAlias({"connectorType", "connector", "socket"})
    private ConnectorType connectorType;

    @NotNull(message = "Power output (kW) is required")
    @Positive(message = "Power output must be greater than 0")
    @com.fasterxml.jackson.annotation.JsonAlias({"powerOutputKw", "powerRating", "powerOutput", "powerKw"})
    private Double powerOutputKw;

    private BigDecimal pricePerHour;

    @com.fasterxml.jackson.annotation.JsonAlias({"pricePerKwh", "price", "tariff"})
    private BigDecimal pricePerKwh;

    @Builder.Default
    private PricingModel pricingModel = PricingModel.PER_KWH;

    @com.fasterxml.jackson.annotation.JsonAlias({"accessInstructions", "accessNotes", "instructions"})
    private String accessInstructions;

    @Builder.Default
    private String checkinPasscode = "2026";

    @com.fasterxml.jackson.annotation.JsonAlias({"status"})
    private com.chargeshare.charger.entity.ChargerStatus status;

    @com.fasterxml.jackson.annotation.JsonAlias({"slots", "availabilitySlots", "schedule"})
    private List<AvailabilitySlotDTO> slots;

    @com.fasterxml.jackson.annotation.JsonAlias({"quietHours", "quiet_hours"})
    private List<QuietHoursDTO> quietHours;
}

