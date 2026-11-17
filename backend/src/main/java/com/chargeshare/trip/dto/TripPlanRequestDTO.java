package com.chargeshare.trip.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.io.Serializable;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TripPlanRequestDTO implements Serializable {
    private String corridorId;
    private String vehicleModel;
    private Double batteryCapacityKwh;
    private Double startSocPercent;
    private Double consumptionWhPerKm;
    private Double minSafetySocPercent;

    // Custom Source & Destination support
    private String customOrigin;
    private String customDestination;
    private Double customDistanceKm;
    private Double originLatitude;
    private Double originLongitude;
    private Double destinationLatitude;
    private Double destinationLongitude;
}
