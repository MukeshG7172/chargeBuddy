package com.chargeshare.admin.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "user_moderation_state")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserModerationState {

    @Id
    @Column(name = "user_id", length = 64)
    private String userId;

    @Column(name = "is_suspended", nullable = false)
    private Boolean isSuspended;

    @Column(name = "suspension_reason", columnDefinition = "TEXT")
    private String suspensionReason;

    @Column(name = "failed_checkin_attempts")
    private Integer failedCheckinAttempts;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
        if (isSuspended == null) isSuspended = false;
        if (failedCheckinAttempts == null) failedCheckinAttempts = 0;
    }
}
