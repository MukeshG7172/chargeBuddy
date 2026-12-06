package com.chargeshare.session.service;

import com.chargeshare.booking.entity.Booking;
import com.chargeshare.booking.entity.BookingStatus;
import com.chargeshare.booking.repository.BookingRepository;
import com.chargeshare.charger.entity.Charger;
import com.chargeshare.payment.repository.PaymentRepository;
import com.chargeshare.security.UserPrincipal;
import com.chargeshare.session.dto.SessionTelemetryDTO;
import com.chargeshare.session.dto.StopSessionResponseDTO;
import com.chargeshare.session.entity.ChargingSession;
import com.chargeshare.session.entity.SessionStatus;
import com.chargeshare.session.repository.SessionRepository;
import com.chargeshare.user.entity.Role;
import com.chargeshare.user.entity.User;
import com.chargeshare.user.repository.UserRepository;
import com.chargeshare.vehicle.entity.ConnectorType;
import com.chargeshare.vehicle.entity.Vehicle;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
public class SessionServiceUnitTest {

    @Mock
    private SessionRepository sessionRepository;
    @Mock
    private BookingRepository bookingRepository;
    @Mock
    private PaymentRepository paymentRepository;

    private SessionService sessionService;

    private User driver;
    private User host;
    private Charger charger;
    private Vehicle vehicle;
    private Booking booking;
    private ChargingSession session;
    private UserPrincipal driverPrincipal;

    @BeforeEach
    void setUp() {
        sessionService = new SessionService(sessionRepository, bookingRepository, paymentRepository);

        driver = User.builder()
                .id("driver-1")
                .fullName("Arun Driver")
                .email("driver@chargebuddy.in")
                .role(Role.DRIVER)
                .build();

        host = User.builder()
                .id("host-1")
                .fullName("Rajesh Host")
                .email("host@chargebuddy.in")
                .role(Role.HOST)
                .build();

        charger = Charger.builder()
                .id("charger-1")
                .title("T. Nagar 50kW DC Fast Stall")
                .host(host)
                .powerOutputKw(50.0)
                .connectorType(ConnectorType.CCS_2)
                .pricePerKwh(BigDecimal.valueOf(18.00))
                .build();

        vehicle = Vehicle.builder()
                .id("veh-1")
                .user(driver)
                .makeModel("Tata Nexon EV")
                .batteryCapacityKwh(40.5)
                .build();

        booking = Booking.builder()
                .id("booking-1")
                .driver(driver)
                .charger(charger)
                .vehicle(vehicle)
                .status(BookingStatus.IN_PROGRESS)
                .estimatedCost(BigDecimal.valueOf(360.00))
                .build();

        session = ChargingSession.builder()
                .id("session-1")
                .booking(booking)
                .actualStartTime(LocalDateTime.now().minusMinutes(20))
                .initialSocPercent(25.0)
                .sessionStatus(SessionStatus.STARTED)
                .build();

        driverPrincipal = UserPrincipal.create(driver);
    }

    @Test
    @DisplayName("getSessionById should calculate live telemetry with CC-CV curve and temperature")
    void testGetSessionTelemetry() {
        when(sessionRepository.findById("session-1")).thenReturn(Optional.of(session));

        SessionTelemetryDTO telemetry = sessionService.getSessionById(driverPrincipal, "session-1");

        assertNotNull(telemetry);
        assertEquals(SessionStatus.STARTED, telemetry.getSessionStatus());
        assertTrue(telemetry.getElapsedSeconds() >= 1200);
        assertTrue(telemetry.getCurrentSocPercent() > 25.0);
        assertTrue(telemetry.getEnergyDeliveredKwh() > 0.0);
        assertTrue(telemetry.getCurrentPowerKw() > 0.0);
        assertEquals(400.0, telemetry.getVoltageV());
        assertTrue(telemetry.getTemperatureCelsius() >= 31.0);
        assertTrue(telemetry.getCurrentCost().compareTo(BigDecimal.ZERO) > 0);
    }

    @Test
    @DisplayName("stopSession should terminate session, complete booking, and return receipt")
    void testStopSession() {
        when(sessionRepository.findByIdOrBookingId("session-1", "session-1")).thenReturn(Optional.of(session));
        when(sessionRepository.save(any(ChargingSession.class))).thenAnswer(inv -> inv.getArgument(0));
        when(bookingRepository.save(any(Booking.class))).thenAnswer(inv -> inv.getArgument(0));

        StopSessionResponseDTO stopResponse = sessionService.stopSession(driverPrincipal, "session-1");

        assertNotNull(stopResponse);
        assertEquals(SessionStatus.TERMINATED, stopResponse.getSessionStatus());
        assertTrue(stopResponse.getTotalEnergyKwh() > 0);
        assertTrue(stopResponse.getFinalAmount().compareTo(BigDecimal.ZERO) > 0);
        assertNotNull(stopResponse.getActualEndTime());

        verify(sessionRepository).save(any(ChargingSession.class));
        verify(bookingRepository).save(any(Booking.class));
    }
}
