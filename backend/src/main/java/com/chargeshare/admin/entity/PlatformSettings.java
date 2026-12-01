package com.chargeshare.admin.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "platform_settings")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PlatformSettings {

    @Id
    @Column(length = 32)
    private String id;

    @Column(name = "max_advance_days")
    private Integer maxAdvanceDays;

    @Column(name = "free_cancellation_hours")
    private Integer freeCancellationHours;

    @Column(name = "checkin_grace_mins")
    private Integer checkinGraceMins;

    @Column(name = "max_failed_checkins")
    private Integer maxFailedCheckins;

    @Column(name = "commission_pct")
    private Double commissionPct;

    @Column(name = "gst_pct")
    private Double gstPct;

    @Column(name = "auto_payout_threshold")
    private Double autoPayoutThreshold;

    @Column(name = "geofence_radius_meters")
    private Integer geofenceRadiusMeters;

    @Column(name = "require_eb_bill_kyc")
    private Boolean requireEbBillKyc;

    @Column(name = "maintenance_mode")
    private Boolean maintenanceMode;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @Column(name = "updated_by")
    private String updatedBy;

    @PrePersist
    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
