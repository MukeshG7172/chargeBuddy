package com.chargeshare.trip.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.io.Serializable;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CorridorRouteDTO implements Serializable {
    private String id;
    private String title;
    private String origin;
    private String destination;
    private Double totalDistanceKm;
    private Integer totalDurationMinutes;
    private Integer recommendedStopsCount;
    private String highwayCode;
    private Integer elevationGainMeters;
    private List<TripWaypointDTO> waypoints;
    private String routeSource;
    private String routeNotice;
    private String encodedPolyline;
    private List<RouteCoordinateDTO> routeGeometry;
    private List<NavigationStepDTO> navigationSteps;
}
