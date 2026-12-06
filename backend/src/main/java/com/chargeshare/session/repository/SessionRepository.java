package com.chargeshare.session.repository;

import com.chargeshare.session.entity.ChargingSession;
import com.chargeshare.session.entity.SessionStatus;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface SessionRepository extends JpaRepository<ChargingSession, String> {
    @Override
    @EntityGraph(attributePaths = {"booking", "booking.charger", "booking.charger.host", "booking.vehicle", "booking.driver"})
    Optional<ChargingSession> findById(String id);

    @EntityGraph(attributePaths = {"booking", "booking.charger", "booking.charger.host", "booking.vehicle", "booking.driver"})
    Optional<ChargingSession> findByBookingId(String bookingId);

    List<ChargingSession> findBySessionStatus(SessionStatus status);

    @EntityGraph(attributePaths = {"booking", "booking.charger", "booking.charger.host", "booking.vehicle", "booking.driver"})
    Optional<ChargingSession> findFirstByBookingDriverIdAndSessionStatusInOrderByActualStartTimeDesc(
            String driverId, Collection<SessionStatus> statuses);

    @EntityGraph(attributePaths = {"booking", "booking.charger", "booking.charger.host", "booking.vehicle", "booking.driver"})
    Optional<ChargingSession> findFirstByBookingChargerHostIdAndSessionStatusInOrderByActualStartTimeDesc(
            String hostId, Collection<SessionStatus> statuses);

    @EntityGraph(attributePaths = {"booking", "booking.charger", "booking.charger.host", "booking.vehicle", "booking.driver"})
    Optional<ChargingSession> findFirstByBookingDriverIdOrderByActualStartTimeDesc(String driverId);

    @EntityGraph(attributePaths = {"booking", "booking.charger", "booking.charger.host", "booking.vehicle", "booking.driver"})
    Optional<ChargingSession> findFirstByBookingChargerHostIdOrderByActualStartTimeDesc(String hostId);

    List<ChargingSession> findByBookingDriverIdOrderByActualStartTimeDesc(String driverId);

    List<ChargingSession> findByBookingChargerHostIdOrderByActualStartTimeDesc(String hostId);

    @EntityGraph(attributePaths = {"booking", "booking.charger", "booking.charger.host", "booking.vehicle", "booking.driver"})
    @Query("SELECT s FROM ChargingSession s WHERE s.booking.id = :bookingId OR s.id = :id")
    Optional<ChargingSession> findByIdOrBookingId(@Param("id") String id, @Param("bookingId") String bookingId);

    @EntityGraph(attributePaths = {"booking", "booking.charger", "booking.charger.host", "booking.vehicle", "booking.driver"})
    @Query("SELECT s FROM ChargingSession s WHERE s.sessionStatus IN :statuses AND s.booking.endTime <= :now")
    List<ChargingSession> findExpiredSessions(@Param("statuses") Collection<SessionStatus> statuses, @Param("now") LocalDateTime now);
}

