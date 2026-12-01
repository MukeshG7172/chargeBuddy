package com.chargeshare.admin.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "admin_audit_logs")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AdminAuditLog {

    @Id
    @Column(length = 64)
    private String id;

    @Column(name = "admin_id")
    private String adminId;

    @Column(name = "admin_name", nullable = false)
    private String adminName;

    @Column(nullable = false)
    private String action;

    @Column(name = "target_entity", nullable = false)
    private String targetEntity;

    @Column(name = "target_type")
    private String targetType;

    @Column(columnDefinition = "TEXT")
    private String reason;

    @Column(name = "before_val", columnDefinition = "TEXT")
    private String beforeVal;

    @Column(name = "after_val", columnDefinition = "TEXT")
    private String afterVal;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) createdAt = LocalDateTime.now();
    }
}
