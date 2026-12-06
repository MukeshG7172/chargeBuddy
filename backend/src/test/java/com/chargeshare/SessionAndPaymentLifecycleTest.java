package com.chargeshare;

import com.chargeshare.booking.entity.Booking;
import com.chargeshare.booking.entity.BookingStatus;
import com.chargeshare.booking.repository.BookingRepository;
import com.chargeshare.charger.entity.Charger;
import com.chargeshare.payment.dto.PaymentReceiptDTO;
import com.chargeshare.payment.dto.VerifyPaymentRequestDTO;
import com.chargeshare.payment.entity.PaymentMethod;
import com.chargeshare.payment.entity.PaymentRecord;
import com.chargeshare.payment.entity.PaymentStatus;
import com.chargeshare.payment.repository.PaymentRepository;
import com.chargeshare.payment.service.PaymentService;
import com.chargeshare.security.UserPrincipal;
import com.chargeshare.session.dto.SessionTelemetryDTO;
import com.chargeshare.session.dto.StopSessionResponseDTO;
import com.chargeshare.session.entity.ChargingSession;
import com.chargeshare.session.entity.SessionStatus;
import com.chargeshare.session.repository.SessionRepository;
import com.chargeshare.session.service.SessionService;
import com.chargeshare.user.entity.Role;
import com.chargeshare.user.entity.User;
import com.chargeshare.user.repository.UserRepository;
import com.chargeshare.vehicle.entity.ConnectorType;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class SessionAndPaymentLifecycleTest {

    @Mock
    private PaymentRepository paymentRepository;
    @Mock
    private SessionRepository sessionRepository;
    @Mock
    private BookingRepository bookingRepository;
    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private PaymentService paymentService;

    @InjectMocks
    private SessionService sessionService;

    private User driver;
    private User host;
    private Charger charger;
    private UserPrincipal driverPrincipal;

    @BeforeEach
    void setUp() {
        driver = User.builder()
                .id("driver-1")
                .email("driver@chargebuddy.in")
                .fullName("Test Driver")
                .role(Role.DRIVER)
                .build();

        host = User.builder()
                .id("host-1")
                .email("host@chargebuddy.in")
                .fullName("Test Host")
                .role(Role.HOST)
                .walletBalance(BigDecimal.ZERO)
                .build();

        charger = Charger.builder()
                .id("charger-1")
                .host(host)
                .title("Anna Nagar Fast Charger")
                .address("12 Main Rd")
                .powerOutputKw(7.4)
                .connectorType(ConnectorType.TYPE_2)
                .pricePerKwh(BigDecimal.valueOf(15.00))
                .build();

        driverPrincipal = UserPrincipal.create(driver);
    }

    private Booking buildBooking(LocalDateTime start, LocalDateTime end, BookingStatus status) {
        return Booking.builder()
                .id("booking-1")
                .driver(driver)
                .charger(charger)
                .startTime(start)
                .endTime(end)
                .status(status)
                .estimatedCost(BigDecimal.valueOf(120.00))
                .checkinOtp("123456")
                .isCheckedIn(true)
                .build();
    }

    private ChargingSession buildSession(Booking booking, SessionStatus status, LocalDateTime actualStart) {
        return ChargingSession.builder()
                .id("session-1")
                .booking(booking)
                .actualStartTime(actualStart)
                .initialSocPercent(24.0)
                .energyDeliveredKwh(0.0)
                .totalAmount(BigDecimal.ZERO)
                .sessionStatus(status)
                .build();
    }

    @Test
    void verifyPayment_whileSessionActiveAndTimerRemaining_doesNotEndSession() {
        LocalDateTime now = LocalDateTime.now();
        Booking booking = buildBooking(now.minusMinutes(10), now.plusMinutes(50), BookingStatus.IN_PROGRESS);
        ChargingSession session = buildSession(booking, SessionStatus.STARTED, now.minusMinutes(10));
        PaymentRecord payment = PaymentRecord.builder()
                .id("pay-1")
                .session(session)
                .razorpayOrderId("order-1")
                .amount(BigDecimal.valueOf(120.00))
                .currency("INR")
                .paymentMethod(PaymentMethod.UPI_QR)
                .paymentStatus(PaymentStatus.CREATED)
                .build();

        when(paymentRepository.findById("pay-1")).thenReturn(Optional.of(payment));
        when(paymentRepository.save(any(PaymentRecord.class))).thenAnswer(i -> i.getArgument(0));
        when(userRepository.save(any(User.class))).thenAnswer(i -> i.getArgument(0));

        VerifyPaymentRequestDTO req = VerifyPaymentRequestDTO.builder()
                .paymentId("pay-1")
                .orderId("order-1")
                .simulateSuccess(true)
                .build();

        PaymentReceiptDTO receipt = paymentService.verifyPayment(driverPrincipal, req);

        assertEquals(PaymentStatus.CAPTURED, receipt.getStatus());
        assertEquals(SessionStatus.STARTED, session.getSessionStatus());
        assertNull(session.getActualEndTime());
        assertEquals(BookingStatus.IN_PROGRESS, booking.getStatus());
        assertEquals(0, BigDecimal.valueOf(114.00).compareTo(host.getWalletBalance()));
    }

    @Test
    void verifyPayment_whenSlotTimerExpired_terminatesSessionAndCompletesBooking() {
        LocalDateTime now = LocalDateTime.now();
        Booking booking = buildBooking(now.minusMinutes(70), now.minusMinutes(10), BookingStatus.IN_PROGRESS);
        ChargingSession session = buildSession(booking, SessionStatus.STARTED, now.minusMinutes(70));
        PaymentRecord payment = PaymentRecord.builder()
                .id("pay-2")
                .session(session)
                .razorpayOrderId("order-2")
                .amount(BigDecimal.valueOf(120.00))
                .currency("INR")
                .paymentMethod(PaymentMethod.UPI_QR)
                .paymentStatus(PaymentStatus.CREATED)
                .build();

        when(paymentRepository.findById("pay-2")).thenReturn(Optional.of(payment));
        when(paymentRepository.save(any(PaymentRecord.class))).thenAnswer(i -> i.getArgument(0));
        when(userRepository.save(any(User.class))).thenAnswer(i -> i.getArgument(0));
        when(sessionRepository.save(any(ChargingSession.class))).thenAnswer(i -> i.getArgument(0));
        when(bookingRepository.save(any(Booking.class))).thenAnswer(i -> i.getArgument(0));

        VerifyPaymentRequestDTO req = VerifyPaymentRequestDTO.builder()
                .paymentId("pay-2")
                .orderId("order-2")
                .simulateSuccess(true)
                .build();

        PaymentReceiptDTO receipt = paymentService.verifyPayment(driverPrincipal, req);

        assertEquals(PaymentStatus.CAPTURED, receipt.getStatus());
        assertEquals(SessionStatus.TERMINATED, session.getSessionStatus());
        assertNotNull(session.getActualEndTime());
        assertEquals(BookingStatus.COMPLETED, booking.getStatus());
    }

    @Test
    void stopSession_whenDriverEndsIt_terminatesSessionAndCompletesBooking() {
        LocalDateTime now = LocalDateTime.now();
        Booking booking = buildBooking(now.minusMinutes(15), now.plusMinutes(45), BookingStatus.IN_PROGRESS);
        ChargingSession session = buildSession(booking, SessionStatus.STARTED, now.minusMinutes(15));

        when(sessionRepository.findByIdOrBookingId("session-1", "session-1")).thenReturn(Optional.of(session));
        when(sessionRepository.save(any(ChargingSession.class))).thenAnswer(i -> i.getArgument(0));
        when(bookingRepository.save(any(Booking.class))).thenAnswer(i -> i.getArgument(0));
        when(paymentRepository.findBySessionId("session-1")).thenReturn(Optional.empty());

        StopSessionResponseDTO resp = sessionService.stopSession(driverPrincipal, "session-1");

        assertEquals(SessionStatus.TERMINATED, resp.getSessionStatus());
        assertEquals(SessionStatus.TERMINATED, session.getSessionStatus());
        assertEquals(BookingStatus.COMPLETED, booking.getStatus());
        assertNotNull(booking.getFinalCost());
    }

    @Test
    void getActiveSession_whenTimerExpired_autoTerminatesSession() {
        LocalDateTime now = LocalDateTime.now();
        Booking booking = buildBooking(now.minusMinutes(65), now.minusMinutes(5), BookingStatus.IN_PROGRESS);
        ChargingSession session = buildSession(booking, SessionStatus.STARTED, now.minusMinutes(65));

        when(sessionRepository.findByBookingId("booking-1")).thenReturn(Optional.of(session));
        when(sessionRepository.save(any(ChargingSession.class))).thenAnswer(i -> i.getArgument(0));
        when(bookingRepository.save(any(Booking.class))).thenAnswer(i -> i.getArgument(0));
        when(paymentRepository.findBySessionId("session-1")).thenReturn(Optional.empty());

        SessionTelemetryDTO telemetry = sessionService.getActiveSession(driverPrincipal, "booking-1");

        assertEquals(SessionStatus.TERMINATED, telemetry.getSessionStatus());
        assertEquals(SessionStatus.TERMINATED, session.getSessionStatus());
        assertEquals(BookingStatus.COMPLETED, booking.getStatus());
    }

    @Test
    void getActiveSession_whenTimerNotExpired_remainsActive() {
        LocalDateTime now = LocalDateTime.now();
        Booking booking = buildBooking(now.minusMinutes(10), now.plusMinutes(50), BookingStatus.IN_PROGRESS);
        ChargingSession session = buildSession(booking, SessionStatus.STARTED, now.minusMinutes(10));

        when(sessionRepository.findByBookingId("booking-1")).thenReturn(Optional.of(session));

        SessionTelemetryDTO telemetry = sessionService.getActiveSession(driverPrincipal, "booking-1");

        assertEquals(SessionStatus.STARTED, telemetry.getSessionStatus());
        assertEquals(BookingStatus.IN_PROGRESS, booking.getStatus());
    }
}
