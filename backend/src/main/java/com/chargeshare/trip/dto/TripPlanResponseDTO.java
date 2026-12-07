package com.chargeshare.trip.dto;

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
public class TripPlanResponseDTO implements Serializable {
    private String corridorId;
    private String corridorTitle;
    private String origin;
    private String destination;
    private Double totalDistanceKm;
    private Integer estimatedDriveTimeMinutes;
    private Integer estimatedTravelTimeMinutes;
    private Integer totalChargingTimeMinutes;
    private Double initialSocPercent;
    private Double finalArrivalSocPercent;
    private Double totalEnergyConsumedKwh;
    private BigDecimal estimatedChargingCost;
    private Boolean isFeasibleWithoutStranding;
    private String advice;
    private String routeSource;
    private String routeNotice;
    private String encodedPolyline;
    private List<RouteCoordinateDTO> routeGeometry;
    private List<NavigationStepDTO> navigationSteps;
    private List<TripWaypointDTO> itinerary;
}
