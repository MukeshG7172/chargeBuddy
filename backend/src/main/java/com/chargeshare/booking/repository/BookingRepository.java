package com.chargeshare.booking.repository;

import com.chargeshare.booking.entity.Booking;
import com.chargeshare.booking.entity.BookingStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface BookingRepository extends JpaRepository<Booking, String> {
    List<Booking> findByDriverId(String driverId);

    @EntityGraph(attributePaths = {"driver", "charger", "charger.host", "vehicle"})
    List<Booking> findByDriverIdOrderByStartTimeDesc(String driverId);

    List<Booking> findByChargerId(String chargerId);
    List<Booking> findByChargerHostId(String hostId);
    long countByChargerHostId(String hostId);

    @EntityGraph(attributePaths = {"driver", "charger", "charger.host", "vehicle"})
    @Query("SELECT b FROM Booking b WHERE (b.charger.host.id = :hostId OR LOWER(b.charger.host.email) = LOWER(:email)) " +
           "AND (:chargerId IS NULL OR b.charger.id = :chargerId) " +
           "ORDER BY b.startTime DESC")
    List<Booking> findByHostAndOptionalCharger(@Param("hostId") String hostId,
                                               @Param("email") String email,
                                               @Param("chargerId") String chargerId);

    @EntityGraph(attributePaths = {"driver", "charger", "charger.host", "vehicle"})
    @Query("SELECT b FROM Booking b WHERE (b.charger.host.id = :hostId OR LOWER(b.charger.host.email) = LOWER(:email)) " +
           "AND (:chargerId IS NULL OR b.charger.id = :chargerId) " +
           "AND b.status IN (com.chargeshare.booking.entity.BookingStatus.PENDING, " +
           "com.chargeshare.booking.entity.BookingStatus.CONFIRMED, " +
           "com.chargeshare.booking.entity.BookingStatus.RESCHEDULED) " +
           "AND b.endTime > :now " +
           "ORDER BY b.startTime ASC")
    List<Booking> findUpcomingByHostAndOptionalCharger(@Param("hostId") String hostId,
                                                       @Param("email") String email,
                                                       @Param("chargerId") String chargerId,
                                                       @Param("now") LocalDateTime now);
    List<Booking> findByDriverIdAndStatus(String driverId, BookingStatus status);
    Optional<Booking> findByCheckinOtpAndStatus(String checkinOtp, BookingStatus status);
    Optional<Booking> findFirstByCheckinOtpAndStatusOrderByStartTimeAsc(String checkinOtp, BookingStatus status);

    // Concurrency-guarded interval overlap query:
    // Two intervals [S1, E1] and [S2, E2] overlap iff (newStart < existingEnd AND newEnd > existingStart)
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT b FROM Booking b WHERE b.charger.id = :chargerId " +
           "AND b.status IN ('CONFIRMED', 'IN_PROGRESS', 'PENDING') " +
           "AND (:newStart < b.endTime AND :newEnd > b.startTime)")
    List<Booking> findConflictingBookings(@Param("chargerId") String chargerId,
                                         @Param("newStart") LocalDateTime newStart,
                                         @Param("newEnd") LocalDateTime newEnd);

    // Conflict check excluding current booking (for rescheduling)
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT b FROM Booking b WHERE b.charger.id = :chargerId " +
           "AND b.id <> :excludeBookingId " +
           "AND b.status IN ('CONFIRMED', 'IN_PROGRESS', 'PENDING') " +
           "AND (:newStart < b.endTime AND :newEnd > b.startTime)")
    List<Booking> findConflictingBookingsExcluding(@Param("chargerId") String chargerId,
                                                  @Param("excludeBookingId") String excludeBookingId,
                                                  @Param("newStart") LocalDateTime newStart,
                                                  @Param("newEnd") LocalDateTime newEnd);
}

