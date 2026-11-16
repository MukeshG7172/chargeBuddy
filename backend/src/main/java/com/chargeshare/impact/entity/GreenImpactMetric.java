package com.chargeshare.impact.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "green_impact_metrics")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class GreenImpactMetric {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(name = "\"userId\"", unique = true)
    private String userId;

    @Column(name = "\"totalKwhDelivered\"", nullable = false)
    private Double totalKwhDelivered;

    @Column(name = "\"co2SavedKg\"", nullable = false)
    private Double co2SavedKg;

    @Column(name = "\"stationsAvoidedCount\"", nullable = false)
    private Integer stationsAvoidedCount;

    @Column(name = "\"updatedAt\"")
    private LocalDateTime updatedAt;

    @PrePersist
    @PreUpdate
    protected void onPersistOrUpdate() {
        updatedAt = LocalDateTime.now();
    }
}

