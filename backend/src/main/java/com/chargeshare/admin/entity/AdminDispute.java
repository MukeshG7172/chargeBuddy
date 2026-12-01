package com.chargeshare.admin.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "admin_disputes")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AdminDispute {

    @Id
    @Column(length = 64)
    private String id;

    @Column(name = "booking_id", nullable = false)
    private String bookingId;

    @Column(nullable = false)
    private String category;

    @Column(nullable = false)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "driver_id")
    private String driverId;

    @Column(name = "driver_name")
    private String driverName;

    @Column(name = "host_id")
    private String hostId;

    @Column(name = "host_name")
    private String hostName;

    @Column(name = "charger_title")
    private String chargerTitle;

    @Column(name = "amount_in_dispute", precision = 10, scale = 2)
    private BigDecimal amountInDispute;

    @Column(nullable = false)
    private String status; // OPEN, UNDER_REVIEW, RESOLVED

    @Column(name = "resolution_outcome")
    private String resolutionOutcome;

    @Column(name = "driver_refund_amount", precision = 10, scale = 2)
    private BigDecimal driverRefundAmount;

    @Column(name = "host_payout_amount", precision = 10, scale = 2)
    private BigDecimal hostPayoutAmount;

    @Column(name = "resolution_notes", columnDefinition = "TEXT")
    private String resolutionNotes;

    @Column(name = "opened_at", nullable = false)
    private LocalDateTime openedAt;

    @Column(name = "resolved_at")
    private LocalDateTime resolvedAt;

    @PrePersist
    protected void onCreate() {
        if (openedAt == null) openedAt = LocalDateTime.now();
        if (status == null) status = "OPEN";
    }
}
