package com.chargeshare.payment.repository;

import com.chargeshare.payment.entity.PaymentRecord;
import com.chargeshare.payment.entity.PaymentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PaymentRepository extends JpaRepository<PaymentRecord, String> {
    Optional<PaymentRecord> findBySessionId(String sessionId);
    Optional<PaymentRecord> findByRazorpayOrderId(String razorpayOrderId);
    Optional<PaymentRecord> findByRazorpayPaymentId(String razorpayPaymentId);
    Optional<PaymentRecord> findBySessionBookingId(String bookingId);

    List<PaymentRecord> findBySessionBookingChargerHostIdOrderByCreatedAtDesc(String hostId);
    List<PaymentRecord> findBySessionBookingChargerHostIdAndPaymentStatusOrderByCreatedAtDesc(String hostId, PaymentStatus status);
    List<PaymentRecord> findBySessionBookingDriverIdOrderByCreatedAtDesc(String driverId);

    @Query("SELECT p FROM PaymentRecord p WHERE p.session.id = :ref OR p.session.booking.id = :ref OR p.id = :ref OR p.razorpayOrderId = :ref")
    Optional<PaymentRecord> findByAnyReference(@Param("ref") String ref);
}

