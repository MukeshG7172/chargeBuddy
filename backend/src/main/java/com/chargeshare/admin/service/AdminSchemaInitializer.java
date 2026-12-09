package com.chargeshare.admin.service;

import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * Ensures the auxiliary admin governance tables exist in Supabase PostgreSQL
 * even when spring.jpa.hibernate.ddl-auto is set to none.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class AdminSchemaInitializer {

    private final JdbcTemplate jdbcTemplate;

    @PostConstruct
    public void ensureAdminTablesExist() {
        try {
            jdbcTemplate.execute("""
                CREATE TABLE IF NOT EXISTS admin_audit_logs (
                    id VARCHAR(64) PRIMARY KEY,
                    admin_id VARCHAR(255),
                    admin_name VARCHAR(255) NOT NULL,
                    action VARCHAR(128) NOT NULL,
                    target_entity VARCHAR(255) NOT NULL,
                    target_type VARCHAR(64),
                    reason TEXT,
                    before_val TEXT,
                    after_val TEXT,
                    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
                )
            """);

            jdbcTemplate.execute("""
                CREATE TABLE IF NOT EXISTS admin_disputes (
                    id VARCHAR(64) PRIMARY KEY,
                    booking_id VARCHAR(255) NOT NULL,
                    category VARCHAR(128) NOT NULL,
                    title VARCHAR(255) NOT NULL,
                    description TEXT,
                    driver_id VARCHAR(255),
                    driver_name VARCHAR(255),
                    host_id VARCHAR(255),
                    host_name VARCHAR(255),
                    charger_title VARCHAR(255),
                    amount_in_dispute NUMERIC(10, 2) DEFAULT 0,
                    status VARCHAR(32) NOT NULL DEFAULT 'OPEN',
                    resolution_outcome VARCHAR(64),
                    driver_refund_amount NUMERIC(10, 2),
                    host_payout_amount NUMERIC(10, 2),
                    resolution_notes TEXT,
                    opened_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    resolved_at TIMESTAMP
                )
            """);

            jdbcTemplate.execute("""
                CREATE TABLE IF NOT EXISTS platform_settings (
                    id VARCHAR(32) PRIMARY KEY,
                    max_advance_days INT DEFAULT 7,
                    free_cancellation_hours INT DEFAULT 4,
                    checkin_grace_mins INT DEFAULT 15,
                    max_failed_checkins INT DEFAULT 3,
                    commission_pct DOUBLE PRECISION DEFAULT 12.0,
                    gst_pct DOUBLE PRECISION DEFAULT 18.0,
                    auto_payout_threshold DOUBLE PRECISION DEFAULT 500.0,
                    geofence_radius_meters INT DEFAULT 250,
                    require_eb_bill_kyc BOOLEAN DEFAULT TRUE,
                    maintenance_mode BOOLEAN DEFAULT FALSE,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_by VARCHAR(255)
                )
            """);

            jdbcTemplate.execute("""
                CREATE TABLE IF NOT EXISTS user_moderation_state (
                    user_id VARCHAR(64) PRIMARY KEY,
                    is_suspended BOOLEAN NOT NULL DEFAULT FALSE,
                    suspension_reason TEXT,
                    failed_checkin_attempts INT DEFAULT 0,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            """);

            jdbcTemplate.execute("""
                CREATE TABLE IF NOT EXISTS host_verifications (
                    id VARCHAR(64) PRIMARY KEY,
                    user_id VARCHAR(255) NOT NULL UNIQUE,
                    full_name VARCHAR(255),
                    contact_number VARCHAR(64),
                    id_type VARCHAR(64),
                    masked_id_number VARCHAR(64),
                    raw_id_number VARCHAR(128),
                    eb_consumer_no VARCHAR(64),
                    address TEXT,
                    pincode VARCHAR(20),
                    charger_location TEXT,
                    charger_type VARCHAR(128),
                    documents_json TEXT,
                    status VARCHAR(32) NOT NULL DEFAULT 'PENDING',
                    review_note TEXT,
                    submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    reviewed_at TIMESTAMP,
                    reviewed_by VARCHAR(255)
                )
            """);

            jdbcTemplate.execute("ALTER TABLE host_verifications ADD COLUMN IF NOT EXISTS full_name VARCHAR(255)");
            jdbcTemplate.execute("ALTER TABLE host_verifications ADD COLUMN IF NOT EXISTS contact_number VARCHAR(64)");
            jdbcTemplate.execute("ALTER TABLE host_verifications ADD COLUMN IF NOT EXISTS raw_id_number VARCHAR(128)");
            jdbcTemplate.execute("ALTER TABLE host_verifications ADD COLUMN IF NOT EXISTS charger_location TEXT");
            jdbcTemplate.execute("ALTER TABLE host_verifications ADD COLUMN IF NOT EXISTS charger_type VARCHAR(128)");
            jdbcTemplate.execute("ALTER TABLE host_verifications ADD COLUMN IF NOT EXISTS documents_json TEXT");

            jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_audit_created_at ON admin_audit_logs (created_at DESC, id ASC)");
            jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_audit_action ON admin_audit_logs (action)");
            jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_disputes_opened_at ON admin_disputes (opened_at DESC, id ASC)");
            jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_disputes_status ON admin_disputes (status)");
            jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_disputes_booking_status ON admin_disputes (booking_id, status)");
            jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_verif_user_id ON host_verifications (user_id)");

            // Core discovery, booking & association indexes to avoid seq scans and N+1 bottlenecks
            jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_chargers_status_lat_lng ON chargers (status, latitude, longitude)");
            jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_bookings_driver_start ON bookings (\"driverId\", \"startTime\" DESC)");
            jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_bookings_charger_status ON bookings (\"chargerId\", status)");
            jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_avail_slots_charger ON availability_slots (\"chargerId\")");
            jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_quiet_hours_charger ON quiet_hours (\"chargerId\")");
            jdbcTemplate.execute("UPDATE users SET \"phoneNumber\" = '04447818054' WHERE \"phoneNumber\" = '+91 98765 12345'");

            log.info("[ADMIN] Verified auxiliary admin governance tables in PostgreSQL");
        } catch (Exception ex) {
            log.warn("[ADMIN] Unable to verify/create admin tables automatically: {}", ex.getMessage());
        }
    }
}
