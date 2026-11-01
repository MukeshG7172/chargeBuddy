package com.chargeshare.charger.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "availability_slots")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AvailabilitySlot {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "\"chargerId\"", nullable = false)
    private Charger charger;

    @Column(name = "\"dayOfWeek\"", nullable = false)
    private Integer dayOfWeek; // 1 (Mon) to 7 (Sun)

    @Column(name = "\"startTime\"", nullable = false)
    private String startTime; // "HH:mm"

    @Column(name = "\"endTime\"", nullable = false)
    private String endTime; // "HH:mm"
}

