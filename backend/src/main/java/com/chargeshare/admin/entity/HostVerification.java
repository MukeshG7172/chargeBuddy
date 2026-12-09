package com.chargeshare.admin.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "host_verifications")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class HostVerification {

    @Id
    @Column(length = 64)
    private String id;

    @Column(name = "user_id", nullable = false, unique = true)
    private String userId;

    @Column(name = "full_name")
    private String fullName;

    @Column(name = "contact_number", length = 64)
    private String contactNumber;

    @Column(name = "id_type")
    private String idType;

    @Column(name = "masked_id_number")
    private String maskedIdNumber;

    @Column(name = "raw_id_number", length = 128)
    private String rawIdNumber;

    @Column(name = "eb_consumer_no")
    private String ebConsumerNo;

    @Column(columnDefinition = "TEXT")
    private String address;

    @Column(length = 20)
    private String pincode;

    @Column(name = "charger_location", columnDefinition = "TEXT")
    private String chargerLocation;

    @Column(name = "charger_type", length = 128)
    private String chargerType;

    @Column(name = "documents_json", columnDefinition = "TEXT")
    private String documentsJson;

    @Column(nullable = false)
    private String status; // PENDING, APPROVED, REJECTED, INFO_REQUESTED

    @Column(name = "review_note", columnDefinition = "TEXT")
    private String reviewNote;

    @Column(name = "submitted_at")
    private LocalDateTime submittedAt;

    @Column(name = "reviewed_at")
    private LocalDateTime reviewedAt;

    @Column(name = "reviewed_by")
    private String reviewedBy;
}
