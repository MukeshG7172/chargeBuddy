package com.chargeshare.payment.entity;

import com.chargeshare.session.entity.ChargingSession;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcType;
import org.hibernate.dialect.PostgreSQLEnumJdbcType;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "payments")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PaymentRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "\"sessionId\"", nullable = false, unique = true)
    private ChargingSession session;

    @Column(name = "\"razorpayOrderId\"", unique = true)
    private String razorpayOrderId;

    @Column(name = "\"razorpayPaymentId\"")
    private String razorpayPaymentId;

    @Column(name = "\"razorpaySignature\"")
    private String razorpaySignature;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal amount;

    @Column(nullable = false)
    private String currency;

    @Enumerated(EnumType.STRING)
    @JdbcType(PostgreSQLEnumJdbcType.class)
    @Column(name = "\"paymentMethod\"", columnDefinition = "PaymentMethod")
    private PaymentMethod paymentMethod;

    @Enumerated(EnumType.STRING)
    @JdbcType(PostgreSQLEnumJdbcType.class)
    @Column(name = "\"paymentStatus\"", columnDefinition = "PaymentStatus")
    private PaymentStatus paymentStatus;

    @Column(name = "\"completedAt\"")
    private LocalDateTime completedAt;

    @Column(name = "\"createdAt\"")
    private LocalDateTime createdAt;

    @Column(name = "\"updatedAt\"")
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) createdAt = LocalDateTime.now();
        if (updatedAt == null) updatedAt = LocalDateTime.now();
        if (currency == null) currency = "INR";
        if (paymentMethod == null) paymentMethod = PaymentMethod.UPI_QR;
        if (paymentStatus == null) paymentStatus = PaymentStatus.CREATED;
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}

