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
public class NavigationStepDTO implements Serializable {
    private String instruction;
    private String roadName;
    private String maneuverType;
    private String maneuverModifier;
    private Double distanceKm;
    private Integer durationMinutes;
    private Double latitude;
    private Double longitude;
}
