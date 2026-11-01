package com.chargeshare.charger.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "quiet_hours")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class QuietHours {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "\"chargerId\"", nullable = false)
    private Charger charger;

    @Column(name = "\"dayOfWeek\"", nullable = false)
    private Integer dayOfWeek; // 1 to 7

    @Column(name = "\"quietStart\"", nullable = false)
    private String quietStart; // "HH:mm"

    @Column(name = "\"quietEnd\"", nullable = false)
    private String quietEnd; // "HH:mm"

    private String reason;
}

