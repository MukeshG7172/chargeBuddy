package com.chargeshare.trip.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcType;
import org.hibernate.dialect.PostgreSQLEnumJdbcType;

import java.time.LocalDateTime;

@Entity
@Table(name = "fleet_vehicles")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FleetVehicle {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(name = "\"regNumber\"", nullable = false, unique = true)
    private String regNumber;

    @Column(name = "\"driverName\"", nullable = false)
    private String driverName;

    @Column(name = "\"batterySoc\"", nullable = false)
    private Integer batterySoc;

    @Column(name = "\"rangeKm\"", nullable = false)
    private Double rangeKm;

    @Enumerated(EnumType.STRING)
    @JdbcType(PostgreSQLEnumJdbcType.class)
    @Column(columnDefinition = "FleetVehicleStatus")
    private FleetVehicleStatus status;

    @Column(name = "\"currentLat\"", nullable = false)
    private Double currentLat;

    @Column(name = "\"currentLng\"", nullable = false)
    private Double currentLng;

    @Column(name = "\"currentRoute\"")
    private String currentRoute;

    @Column(name = "\"partnerName\"")
    private String partnerName;

    @Column(name = "\"createdAt\"", insertable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "\"updatedAt\"", insertable = false, updatable = false)
    private LocalDateTime updatedAt;
}

