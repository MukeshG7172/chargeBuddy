package com.chargeshare.session.entity;

import com.chargeshare.booking.entity.Booking;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcType;
import org.hibernate.dialect.PostgreSQLEnumJdbcType;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "charging_sessions")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ChargingSession {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "\"bookingId\"", nullable = false, unique = true)
    private Booking booking;

    @Column(name = "\"actualStartTime\"", nullable = false)
    private LocalDateTime actualStartTime;

    @Column(name = "\"actualEndTime\"")
    private LocalDateTime actualEndTime;

    @Column(name = "\"initialSocPercent\"")
    private Double initialSocPercent;

    @Column(name = "\"finalSocPercent\"")
    private Double finalSocPercent;

    @Column(name = "\"energyDeliveredKwh\"", nullable = false)
    private Double energyDeliveredKwh;

    @Column(name = "\"totalAmount\"", precision = 10, scale = 2, nullable = false)
    private BigDecimal totalAmount;

    @Enumerated(EnumType.STRING)
    @JdbcType(PostgreSQLEnumJdbcType.class)
    @Column(name = "\"sessionStatus\"", columnDefinition = "SessionStatus")
    private SessionStatus sessionStatus;

    @Column(name = "\"createdAt\"")
    private LocalDateTime createdAt;

    @Column(name = "\"updatedAt\"")
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) createdAt = LocalDateTime.now();
        if (updatedAt == null) updatedAt = LocalDateTime.now();
        if (actualStartTime == null) actualStartTime = LocalDateTime.now();
        if (initialSocPercent == null) initialSocPercent = 20.0;
        if (energyDeliveredKwh == null) energyDeliveredKwh = 0.0;
        if (totalAmount == null) totalAmount = BigDecimal.ZERO;
        if (sessionStatus == null) sessionStatus = SessionStatus.STARTED;
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}

