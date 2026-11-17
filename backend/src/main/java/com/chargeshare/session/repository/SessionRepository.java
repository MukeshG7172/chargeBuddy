package com.chargeshare.session.repository;

import com.chargeshare.session.entity.ChargingSession;
import com.chargeshare.session.entity.SessionStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface SessionRepository extends JpaRepository<ChargingSession, String> {
    Optional<ChargingSession> findByBookingId(String bookingId);
    List<ChargingSession> findBySessionStatus(SessionStatus status);

    Optional<ChargingSession> findFirstByBookingDriverIdAndSessionStatusInOrderByActualStartTimeDesc(
            String driverId, Collection<SessionStatus> statuses);

    Optional<ChargingSession> findFirstByBookingChargerHostIdAndSessionStatusInOrderByActualStartTimeDesc(
            String hostId, Collection<SessionStatus> statuses);

    Optional<ChargingSession> findFirstByBookingDriverIdOrderByActualStartTimeDesc(String driverId);

    Optional<ChargingSession> findFirstByBookingChargerHostIdOrderByActualStartTimeDesc(String hostId);

    List<ChargingSession> findByBookingDriverIdOrderByActualStartTimeDesc(String driverId);

    List<ChargingSession> findByBookingChargerHostIdOrderByActualStartTimeDesc(String hostId);

    @Query("SELECT s FROM ChargingSession s WHERE s.booking.id = :bookingId OR s.id = :id")
    Optional<ChargingSession> findByIdOrBookingId(@Param("id") String id, @Param("bookingId") String bookingId);
}

