package com.chargeshare.session.repository;

import com.chargeshare.session.entity.ChargingSession;
import com.chargeshare.session.entity.SessionStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface SessionRepository extends JpaRepository<ChargingSession, String> {
    Optional<ChargingSession> findByBookingId(String bookingId);
    List<ChargingSession> findBySessionStatus(SessionStatus status);
}

