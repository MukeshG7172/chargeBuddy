package com.chargeshare.booking.entity;

import com.chargeshare.charger.entity.Charger;
import com.chargeshare.user.entity.User;
import com.chargeshare.vehicle.entity.Vehicle;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcType;
import org.hibernate.dialect.PostgreSQLEnumJdbcType;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "bookings")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Booking {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "\"driverId\"", nullable = false)
    private User driver;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "\"chargerId\"", nullable = false)
    private Charger charger;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "\"vehicleId\"")
    private Vehicle vehicle;

    @Column(name = "\"startTime\"", nullable = false)
    private LocalDateTime startTime;

    @Column(name = "\"endTime\"", nullable = false)
    private LocalDateTime endTime;

    @Enumerated(EnumType.STRING)
    @JdbcType(PostgreSQLEnumJdbcType.class)
    @Column(columnDefinition = "BookingStatus")
    private BookingStatus status;

    @Column(name = "\"estimatedCost\"", precision = 10, scale = 2, nullable = false)
    private BigDecimal estimatedCost;

    @Column(name = "\"finalCost\"", precision = 10, scale = 2)
    private BigDecimal finalCost;

    @Column(name = "\"checkinOtp\"", nullable = false)
    private String checkinOtp;

    @Column(name = "\"isCheckedIn\"")
    private Boolean isCheckedIn;

    @Column(name = "\"createdAt\"")
    private LocalDateTime createdAt;

    @Column(name = "\"updatedAt\"")
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) createdAt = LocalDateTime.now();
        if (updatedAt == null) updatedAt = LocalDateTime.now();
        if (isCheckedIn == null) isCheckedIn = false;
        if (status == null) status = BookingStatus.CONFIRMED;
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}

