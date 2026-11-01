package com.chargeshare.user.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcType;
import org.hibernate.dialect.PostgreSQLEnumJdbcType;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "users")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(name = "\"passwordHash\"")
    private String passwordHash;

    @Column(name = "\"fullName\"", nullable = false)
    private String fullName;

    @Column(name = "\"phoneNumber\"")
    private String phoneNumber;

    @Enumerated(EnumType.STRING)
    @JdbcType(PostgreSQLEnumJdbcType.class)
    @Column(columnDefinition = "Role")
    private Role role;

    @Column(name = "\"isVerified\"")
    private Boolean isVerified;

    @Column(name = "\"walletBalance\"", precision = 10, scale = 2)
    private BigDecimal walletBalance;

    @Column(name = "\"loginPin\"")
    private String loginPin;

    @Column(name = "\"createdAt\"", insertable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "\"updatedAt\"", insertable = false, updatable = false)
    private LocalDateTime updatedAt;
}
