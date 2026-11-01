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

    @Column(name = "\"createdAt\"", insertable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "\"updatedAt\"", insertable = false, updatable = false)
    private LocalDateTime updatedAt;
}
