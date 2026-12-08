package com.chargeshare.payment.service;

import com.chargeshare.booking.entity.Booking;
import com.chargeshare.booking.entity.BookingStatus;
import com.chargeshare.booking.repository.BookingRepository;
import com.chargeshare.charger.entity.Charger;
import com.chargeshare.exception.ApiException;
import com.chargeshare.payment.dto.*;
import com.chargeshare.payment.entity.PaymentMethod;
import com.chargeshare.payment.entity.PaymentRecord;
import com.chargeshare.payment.entity.PaymentStatus;
import com.chargeshare.payment.repository.PaymentRepository;
import com.chargeshare.security.UserPrincipal;
import com.chargeshare.session.entity.ChargingSession;
import com.chargeshare.session.entity.SessionStatus;
import com.chargeshare.session.repository.SessionRepository;
import com.chargeshare.user.entity.Role;
import com.chargeshare.user.entity.User;
import com.chargeshare.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class PaymentServiceUnitTest {

    @Mock
    private PaymentRepository paymentRepository;
    @Mock
    private SessionRepository sessionRepository;
    @Mock
    private BookingRepository bookingRepository;
    @Mock
    private UserRepository userRepository;

    private PaymentService paymentService;

    private User driver;
    private User host;
    private Charger charger;
    private Booking booking;
    private ChargingSession session;
    private UserPrincipal driverPrincipal;

    @BeforeEach
    void setUp() {
        paymentService = new PaymentService(paymentRepository, sessionRepository, bookingRepository, userRepository);

        driver = User.builder()
                .id("driver-1")
                .fullName("Arun Driver")
                .email("driver@chargebuddy.in")
                .role(Role.DRIVER)
                .walletBalance(BigDecimal.valueOf(500.00))
                .build();

        host = User.builder()
                .id("host-1")
                .fullName("Rajesh Host")
                .email("host@chargebuddy.in")
                .role(Role.HOST)
                .walletBalance(BigDecimal.valueOf(100.00))
                .build();

        charger = Charger.builder()
                .id("charger-1")
                .title("Anna Nagar 50kW Fast Station")
                .host(host)
                .pricePerKwh(BigDecimal.valueOf(18.00))
                .build();

        booking = Booking.builder()
                .id("booking-1")
                .driver(driver)
                .charger(charger)
                .status(BookingStatus.IN_PROGRESS)
                .estimatedCost(BigDecimal.valueOf(360.00))
                .build();

        session = ChargingSession.builder()
                .id("session-1")
                .booking(booking)
                .actualStartTime(LocalDateTime.now().minusMinutes(45))
                .energyDeliveredKwh(20.0)
                .totalAmount(BigDecimal.valueOf(360.00))
                .sessionStatus(SessionStatus.STARTED)
                .build();

        driverPrincipal = UserPrincipal.create(driver);
    }

    @Test
    @DisplayName("initiatePayment should generate BharatQR and Razorpay order ID")
    void testInitiatePayment() {
        when(sessionRepository.findById("session-1")).thenReturn(Optional.of(session));
        when(paymentRepository.findBySessionId("session-1")).thenReturn(Optional.empty());
        when(paymentRepository.save(any(PaymentRecord.class))).thenAnswer(inv -> {
            PaymentRecord pr = inv.getArgument(0);
            pr.setId("pay-rec-1");
            return pr;
        });

        InitiatePaymentRequestDTO request = InitiatePaymentRequestDTO.builder()
                .sessionId("session-1")
                .paymentMethod(PaymentMethod.UPI_QR)
                .build();

        PaymentOrderResponseDTO response = paymentService.initiatePayment(driverPrincipal, request);

        assertNotNull(response);
        assertEquals(BigDecimal.valueOf(360.00), response.getAmount());
        assertNotNull(response.getOrderId());
        assertTrue(response.getOrderId().startsWith("order_CB_"));
        assertNotNull(response.getUpiUri());
        assertTrue(response.getUpiUri().startsWith("upi://pay?pa="));
        assertTrue(response.getUpiUri().contains("&am=360.00"));
    }

    @Test
    @DisplayName("verifyPayment should credit 95% host cut to host wallet and complete booking once session ended")
    void testVerifyPaymentSettlement() {
        session.setSessionStatus(SessionStatus.TERMINATED);
        PaymentRecord existingPayment = PaymentRecord.builder()
                .id("pay-rec-1")
                .session(session)
                .razorpayOrderId("order_CB_12345")
                .amount(BigDecimal.valueOf(360.00))
                .paymentStatus(PaymentStatus.CREATED)
                .build();

        when(paymentRepository.findById("pay-rec-1")).thenReturn(Optional.of(existingPayment));
        when(paymentRepository.save(any(PaymentRecord.class))).thenAnswer(inv -> inv.getArgument(0));

        VerifyPaymentRequestDTO verifyReq = VerifyPaymentRequestDTO.builder()
                .paymentId("pay-rec-1")
                .orderId("order_CB_12345")
                .razorpayPaymentId("pay_RZP_998877")
                .razorpaySignature("sig_valid_123")
                .build();

        PaymentReceiptDTO receipt = paymentService.verifyPayment(driverPrincipal, verifyReq);

        assertNotNull(receipt);
        assertEquals(PaymentStatus.CAPTURED, receipt.getStatus());

        // Verify host wallet credited with 95% of ₹360 = ₹342.00
        // Previous balance was ₹100.00, new balance must be ₹442.00
        ArgumentCaptor<User> hostCaptor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(hostCaptor.capture());
        User updatedHost = hostCaptor.getValue();
        assertEquals(new BigDecimal("442.00"), updatedHost.getWalletBalance());

        // Verify booking status is COMPLETED
        ArgumentCaptor<Booking> bookingCaptor = ArgumentCaptor.forClass(Booking.class);
        verify(bookingRepository).save(bookingCaptor.capture());
        Booking updatedBooking = bookingCaptor.getValue();
        assertEquals(BookingStatus.COMPLETED, updatedBooking.getStatus());
        assertEquals(BigDecimal.valueOf(360.00), updatedBooking.getFinalCost());
    }

    @Test
    @DisplayName("verifyPayment should verify Razorpay Payment Link HMAC signature and lookup by bookingId")
    void testVerifyPaymentLinkCallbackWithValidSignature() throws Exception {
        ReflectionTestUtils.setField(paymentService, "razorpayKeySecret", "rzp_test_secret_abc");
        session.setSessionStatus(SessionStatus.TERMINATED);

        PaymentRecord existingPayment = PaymentRecord.builder()
                .id("pay-rec-2")
                .session(session)
                .razorpayOrderId("order_CB_99999")
                .amount(BigDecimal.valueOf(360.00))
                .paymentStatus(PaymentStatus.CREATED)
                .build();

        when(paymentRepository.findBySessionBookingId("booking-1")).thenReturn(Optional.of(existingPayment));
        when(paymentRepository.save(any(PaymentRecord.class))).thenAnswer(inv -> inv.getArgument(0));

        String linkId = "plink_Test123";
        String linkRef = "cb_payrec2_abc";
        String linkStatus = "paid";
        String payId = "pay_LinkSuccess99";
        String sig = hmacSha256(linkId + "|" + linkRef + "|" + linkStatus + "|" + payId, "rzp_test_secret_abc");

        VerifyPaymentRequestDTO verifyReq = VerifyPaymentRequestDTO.builder()
                .bookingId("booking-1")
                .razorpayPaymentId(payId)
                .razorpayPaymentLinkId(linkId)
                .razorpayPaymentLinkReferenceId(linkRef)
                .razorpayPaymentLinkStatus(linkStatus)
                .razorpaySignature(sig)
                .simulateSuccess(false)
                .build();

        PaymentReceiptDTO receipt = paymentService.verifyPayment(driverPrincipal, verifyReq);

        assertNotNull(receipt);
        assertEquals(PaymentStatus.CAPTURED, receipt.getStatus());
        assertEquals(payId, receipt.getTransactionReference());
    }

    @Test
    @DisplayName("verifyPayment should reject invalid Razorpay Payment Link signature or unpaid status")
    void testVerifyPaymentLinkCallbackRejectsInvalidSignatureOrStatus() {
        ReflectionTestUtils.setField(paymentService, "razorpayKeySecret", "rzp_test_secret_abc");
        PaymentRecord existingPayment = PaymentRecord.builder()
                .id("pay-rec-3")
                .session(session)
                .razorpayOrderId("order_CB_88888")
                .amount(BigDecimal.valueOf(360.00))
                .paymentStatus(PaymentStatus.CREATED)
                .build();

        when(paymentRepository.findById("pay-rec-3")).thenReturn(Optional.of(existingPayment));

        VerifyPaymentRequestDTO badSigReq = VerifyPaymentRequestDTO.builder()
                .paymentId("pay-rec-3")
                .razorpayPaymentId("pay_Link123")
                .razorpayPaymentLinkId("plink_Test123")
                .razorpayPaymentLinkReferenceId("cb_ref")
                .razorpayPaymentLinkStatus("paid")
                .razorpaySignature("invalid_sig")
                .simulateSuccess(false)
                .build();
        assertThrows(ApiException.class, () -> paymentService.verifyPayment(driverPrincipal, badSigReq));

        VerifyPaymentRequestDTO unpaidReq = VerifyPaymentRequestDTO.builder()
                .paymentId("pay-rec-3")
                .razorpayPaymentId("pay_Link123")
                .razorpayPaymentLinkId("plink_Test123")
                .razorpayPaymentLinkReferenceId("cb_ref")
                .razorpayPaymentLinkStatus("cancelled")
                .razorpaySignature("any")
                .simulateSuccess(false)
                .build();
        assertThrows(ApiException.class, () -> paymentService.verifyPayment(driverPrincipal, unpaidReq));
    }

    private static String hmacSha256(String data, String secret) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        byte[] raw = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
        StringBuilder hex = new StringBuilder(raw.length * 2);
        for (byte b : raw) {
            hex.append(String.format("%02x", b));
        }
        return hex.toString();
    }
}
