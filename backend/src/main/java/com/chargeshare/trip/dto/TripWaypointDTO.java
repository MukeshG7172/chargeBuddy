package com.chargeshare.trip.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.io.Serializable;
import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TripWaypointDTO implements Serializable {
    private String id;
    private String name;
    private Double distanceKmFromStart;
    private Double distanceFromPrevKm;
    private Double arrivalSocPercent;
    private Double targetDepartureSocPercent;
    private Long recommendedChargeMinutes;
    private Double powerOutputKw;
    private String connectorType;
    private Double latitude;
    private Double longitude;
    private String chargerId;
    private String amenities;
    private BigDecimal pricePerKwh;
    private Boolean isChargingStop;
}
