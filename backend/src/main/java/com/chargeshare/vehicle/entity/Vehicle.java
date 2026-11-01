package com.chargeshare.vehicle.entity;

import com.chargeshare.user.entity.User;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcType;
import org.hibernate.dialect.PostgreSQLEnumJdbcType;

import java.time.LocalDateTime;

@Entity
@Table(name = "vehicles")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Vehicle {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "\"userId\"", nullable = false)
    private User user;

    @Column(name = "\"makeModel\"", nullable = false)
    private String makeModel;

    @Column(name = "\"regNumber\"")
    private String regNumber;

    @Enumerated(EnumType.STRING)
    @JdbcType(PostgreSQLEnumJdbcType.class)
    @Column(name = "\"connectorType\"", columnDefinition = "ConnectorType")
    private ConnectorType connectorType;

    @Column(name = "\"batteryCapacityKwh\"")
    private Double batteryCapacityKwh;

    @Column(name = "\"maxChargingRateKw\"")
    private Double maxChargingRateKw;

    @Column(name = "\"efficiencyKmPerKwh\"")
    private Double efficiencyKmPerKwh;

    @Column(name = "\"isDefault\"")
    private Boolean isDefault;

    @Column(name = "\"createdAt\"")
    private LocalDateTime createdAt;

    @Column(name = "\"updatedAt\"")
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) createdAt = LocalDateTime.now();
        if (updatedAt == null) updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}

