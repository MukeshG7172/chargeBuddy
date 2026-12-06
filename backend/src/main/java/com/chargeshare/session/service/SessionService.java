package com.chargeshare.session.service;

import com.chargeshare.booking.entity.Booking;
import com.chargeshare.booking.entity.BookingStatus;
import com.chargeshare.booking.repository.BookingRepository;
import com.chargeshare.charger.entity.Charger;
import com.chargeshare.exception.ApiException;
import com.chargeshare.payment.entity.PaymentRecord;
import com.chargeshare.payment.entity.PaymentStatus;
import com.chargeshare.payment.repository.PaymentRepository;
import com.chargeshare.security.UserPrincipal;
import com.chargeshare.session.dto.SessionTelemetryDTO;
import com.chargeshare.session.dto.StopSessionResponseDTO;
import com.chargeshare.session.entity.ChargingSession;
import com.chargeshare.session.entity.SessionStatus;
import com.chargeshare.session.repository.SessionRepository;
import com.chargeshare.user.entity.Role;
import com.chargeshare.vehicle.entity.ConnectorType;
import com.chargeshare.vehicle.entity.Vehicle;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
public class SessionService {

    private final SessionRepository sessionRepository;
    private final BookingRepository bookingRepository;
    private final PaymentRepository paymentRepository;

    /**
     * Start a charging session linked to a verified booking.
     */
    @Transactional
    public ChargingSession startSessionForBooking(Booking booking) {
        log.info("Starting charging session for booking {}", booking.getId());

        Optional<ChargingSession> existing = sessionRepository.findByBookingId(booking.getId());
        if (existing.isPresent()) {
            ChargingSession s = existing.get();
            if (s.getSessionStatus() == SessionStatus.TERMINATED) {
                s.setSessionStatus(SessionStatus.STARTED);
                s.setActualStartTime(LocalDateTime.now());
                s.setActualEndTime(null);
                sessionRepository.save(s);
            }
            return s;
        }

        Double initialSoc = 24.0; // Standard starting SOC default
        if (booking.getVehicle() != null && booking.getVehicle().getBatteryCapacityKwh() != null) {
            initialSoc = 22.0;
        }

        ChargingSession session = ChargingSession.builder()
                .booking(booking)
                .actualStartTime(LocalDateTime.now())
                .initialSocPercent(initialSoc)
                .energyDeliveredKwh(0.0)
                .totalAmount(BigDecimal.ZERO)
                .sessionStatus(SessionStatus.STARTED)
                .build();

        ChargingSession saved = sessionRepository.save(session);

        booking.setIsCheckedIn(true);
        booking.setStatus(BookingStatus.IN_PROGRESS);
        bookingRepository.save(booking);

        log.info("Charging session created: id={}, bookingId={}", saved.getId(), booking.getId());
        return saved;
    }

    /**
     * Explicit start by booking ID (e.g. driver or host clicks 'Start Charging' after arrival).
     */
    @Transactional
    public SessionTelemetryDTO startSessionByBookingId(UserPrincipal principal, String bookingId) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Booking not found with ID: " + bookingId));

        boolean isDriver = booking.getDriver() != null && booking.getDriver().getId().equals(principal.getId());
        boolean isHost = booking.getCharger() != null && booking.getCharger().getHost() != null &&
                booking.getCharger().getHost().getId().equals(principal.getId());
        boolean isAdmin = principal.getRole() == Role.ADMIN;

        if (!isDriver && !isHost && !isAdmin) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Not authorized to start session for this booking.");
        }

        ChargingSession session = startSessionForBooking(booking);
        return computeTelemetry(session);
    }

    /**
     * Retrieve active session and calculated real-time telemetry.
     */
    @Transactional
    public SessionTelemetryDTO getActiveSession(UserPrincipal principal, String bookingId) {
        ChargingSession session = null;

        if (bookingId != null && !bookingId.isBlank() && !"undefined".equalsIgnoreCase(bookingId)) {
            session = sessionRepository.findByBookingId(bookingId).orElse(null);
        }

        if (session == null) {
            List<SessionStatus> activeStatuses = List.of(SessionStatus.STARTED, SessionStatus.PAUSED);

            if (principal.getRole() == Role.HOST) {
                session = sessionRepository.findFirstByBookingChargerHostIdAndSessionStatusInOrderByActualStartTimeDesc(
                        principal.getId(), activeStatuses).orElse(null);

                if (session == null) {
                    session = sessionRepository.findFirstByBookingChargerHostIdOrderByActualStartTimeDesc(
                            principal.getId()).orElse(null);
                }
            } else {
                session = sessionRepository.findFirstByBookingDriverIdAndSessionStatusInOrderByActualStartTimeDesc(
                        principal.getId(), activeStatuses).orElse(null);

                if (session == null) {
                    session = sessionRepository.findFirstByBookingDriverIdOrderByActualStartTimeDesc(
                            principal.getId()).orElse(null);
                }
            }
        }

        if (session == null) {
            throw new ApiException(HttpStatus.NOT_FOUND, "No active or recent charging session found.");
        }

        session = terminateExpiredSessionIfNeeded(session);
        return computeTelemetry(session);
    }

    /**
     * Retrieve session telemetry by session ID.
     */
    @Transactional
    public SessionTelemetryDTO getSessionById(UserPrincipal principal, String sessionId) {
        ChargingSession session = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Session not found with ID: " + sessionId));

        session = terminateExpiredSessionIfNeeded(session);
        return computeTelemetry(session);
    }

    /**
     * Stop active charging session and finalize billing.
     */
    @Transactional
    public StopSessionResponseDTO stopSession(UserPrincipal principal, String sessionIdOrBookingId) {
        log.info("User {} requesting stop session for {}", principal.getId(), sessionIdOrBookingId);

        ChargingSession session = sessionRepository.findByIdOrBookingId(sessionIdOrBookingId, sessionIdOrBookingId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Charging session not found: " + sessionIdOrBookingId));

        Booking booking = session.getBooking();
        boolean isDriver = booking.getDriver() != null && booking.getDriver().getId().equals(principal.getId());
        boolean isHost = booking.getCharger() != null && booking.getCharger().getHost() != null &&
                booking.getCharger().getHost().getId().equals(principal.getId());
        boolean isAdmin = principal.getRole() == Role.ADMIN;

        if (!isDriver && !isHost && !isAdmin) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You do not have permission to stop this session.");
        }

        // If already stopped, return current state
        if (session.getSessionStatus() == SessionStatus.TERMINATED) {
            long duration = session.getActualEndTime() != null
                    ? Duration.between(session.getActualStartTime(), session.getActualEndTime()).toMinutes()
                    : 0;

            return StopSessionResponseDTO.builder()
                    .sessionId(session.getId())
                    .bookingId(booking.getId())
                    .sessionStatus(session.getSessionStatus())
                    .totalEnergyKwh(session.getEnergyDeliveredKwh())
                    .finalAmount(session.getTotalAmount())
                    .actualStartTime(session.getActualStartTime())
                    .actualEndTime(session.getActualEndTime())
                    .durationMinutes(duration)
                    .initialSocPercent(session.getInitialSocPercent())
                    .finalSocPercent(session.getFinalSocPercent())
                    .message("Session was already completed.")
                    .build();
        }

        LocalDateTime endTime = LocalDateTime.now();
        SessionTelemetryDTO telemetry = finalizeSession(session, endTime);
        long durationMinutes = Math.max(1, Duration.between(session.getActualStartTime(), endTime).toMinutes());

        log.info("Charging session stopped successfully: id={}, energyDelivered={} kWh, finalAmount=₹{}",
                session.getId(), telemetry.getEnergyDeliveredKwh(), telemetry.getCurrentCost());

        return StopSessionResponseDTO.builder()
                .sessionId(session.getId())
                .bookingId(booking.getId())
                .sessionStatus(SessionStatus.TERMINATED)
                .totalEnergyKwh(telemetry.getEnergyDeliveredKwh())
                .finalAmount(telemetry.getCurrentCost())
                .actualStartTime(session.getActualStartTime())
                .actualEndTime(endTime)
                .durationMinutes(durationMinutes)
                .initialSocPercent(session.getInitialSocPercent())
                .finalSocPercent(telemetry.getCurrentSocPercent())
                .message("Charging completed successfully. Relay opened.")
                .build();
    }

    /**
     * Periodically terminate any active charging sessions whose booking slot timer has elapsed.
     */
    @Scheduled(fixedDelay = 30000)
    @Transactional
    public void expireElapsedSessions() {
        List<ChargingSession> expired = sessionRepository.findExpiredSessions(
                List.of(SessionStatus.STARTED, SessionStatus.PAUSED), LocalDateTime.now());
        for (ChargingSession session : expired) {
            terminateExpiredSessionIfNeeded(session);
        }
    }

    /**
     * End an IN_PROGRESS booking if its scheduled endTime has elapsed.
     */
    @Transactional
    public void finalizeExpiredBooking(Booking booking) {
        if (booking == null || booking.getStatus() != BookingStatus.IN_PROGRESS) {
            return;
        }
        if (booking.getEndTime() == null || booking.getEndTime().isAfter(LocalDateTime.now())) {
            return;
        }
        Optional<ChargingSession> sessionOpt = sessionRepository.findByBookingId(booking.getId());
        if (sessionOpt.isPresent()) {
            terminateExpiredSessionIfNeeded(sessionOpt.get());
            return;
        }
        booking.setStatus(BookingStatus.COMPLETED);
        if (booking.getFinalCost() == null) {
            booking.setFinalCost(booking.getEstimatedCost());
        }
        bookingRepository.save(booking);
    }

    /**
     * Terminate a session when its booked slot timer runs out.
     */
    @Transactional
    public ChargingSession terminateExpiredSessionIfNeeded(ChargingSession session) {
        if (session == null || session.getSessionStatus() == SessionStatus.TERMINATED) {
            return session;
        }
        Booking booking = session.getBooking();
        if (booking == null || booking.getEndTime() == null || booking.getEndTime().isAfter(LocalDateTime.now())) {
            return session;
        }
        LocalDateTime start = session.getActualStartTime() != null ? session.getActualStartTime() : LocalDateTime.now();
        LocalDateTime endTime = booking.getEndTime().isAfter(start) ? booking.getEndTime() : LocalDateTime.now();
        log.info("Slot timer expired for session {} (booking {}, endTime {}). Auto-terminating session.",
                session.getId(), booking.getId(), booking.getEndTime());
        finalizeSession(session, endTime);
        return session;
    }

    private SessionTelemetryDTO finalizeSession(ChargingSession session, LocalDateTime endTime) {
        Booking booking = session.getBooking();
        SessionTelemetryDTO telemetry = computeTelemetry(session, endTime);

        session.setActualEndTime(endTime);
        session.setEnergyDeliveredKwh(telemetry.getEnergyDeliveredKwh());
        session.setTotalAmount(telemetry.getCurrentCost());
        session.setFinalSocPercent(telemetry.getCurrentSocPercent());
        session.setSessionStatus(SessionStatus.TERMINATED);
        sessionRepository.save(session);

        BigDecimal finalCost = paymentRepository.findBySessionId(session.getId())
                .filter(p -> p.getPaymentStatus() == PaymentStatus.CAPTURED)
                .map(PaymentRecord::getAmount)
                .orElse(telemetry.getCurrentCost());

        booking.setStatus(BookingStatus.COMPLETED);
        booking.setFinalCost(finalCost);
        bookingRepository.save(booking);
        return telemetry;
    }

    /**
     * Pause charging relay.
     */
    @Transactional
    public SessionTelemetryDTO pauseSession(UserPrincipal principal, String sessionIdOrBookingId) {
        ChargingSession session = sessionRepository.findByIdOrBookingId(sessionIdOrBookingId, sessionIdOrBookingId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Charging session not found: " + sessionIdOrBookingId));

        session = terminateExpiredSessionIfNeeded(session);
        if (session.getSessionStatus() == SessionStatus.TERMINATED) {
            return computeTelemetry(session);
        }

        session.setSessionStatus(SessionStatus.PAUSED);
        sessionRepository.save(session);
        return computeTelemetry(session);
    }

    /**
     * Resume charging relay.
     */
    @Transactional
    public SessionTelemetryDTO resumeSession(UserPrincipal principal, String sessionIdOrBookingId) {
        ChargingSession session = sessionRepository.findByIdOrBookingId(sessionIdOrBookingId, sessionIdOrBookingId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Charging session not found: " + sessionIdOrBookingId));

        session = terminateExpiredSessionIfNeeded(session);
        if (session.getSessionStatus() == SessionStatus.TERMINATED) {
            return computeTelemetry(session);
        }

        session.setSessionStatus(SessionStatus.STARTED);
        sessionRepository.save(session);
        return computeTelemetry(session);
    }

    // =========================================================================
    // TELEMETRY COMPUTATION ENGINE
    // =========================================================================

    private SessionTelemetryDTO computeTelemetry(ChargingSession session) {
        return computeTelemetry(session, LocalDateTime.now());
    }

    private SessionTelemetryDTO computeTelemetry(ChargingSession session, LocalDateTime asOf) {
        Booking booking = session.getBooking();
        Charger charger = booking != null ? booking.getCharger() : null;
        Vehicle vehicle = booking != null ? booking.getVehicle() : null;

        double ratedKw = charger != null && charger.getPowerOutputKw() != null ? charger.getPowerOutputKw() : 7.4;
        double batteryCapacity = vehicle != null && vehicle.getBatteryCapacityKwh() != null
                ? vehicle.getBatteryCapacityKwh()
                : 40.5; // Default Tata Nexon EV battery

        BigDecimal priceKwh = charger != null && charger.getPricePerKwh() != null
                ? charger.getPricePerKwh()
                : BigDecimal.valueOf(15.50);

        BigDecimal priceHour = charger != null && charger.getPricePerHour() != null
                ? charger.getPricePerHour()
                : BigDecimal.valueOf(75.00);

        double initialSoc = session.getInitialSocPercent() != null ? session.getInitialSocPercent() : 24.0;
        double currentSoc = initialSoc;
        double energyDelivered = session.getEnergyDeliveredKwh() != null ? session.getEnergyDeliveredKwh() : 0.0;
        BigDecimal cost = session.getTotalAmount() != null ? session.getTotalAmount() : BigDecimal.ZERO;

        LocalDateTime startTime = session.getActualStartTime() != null ? session.getActualStartTime() : asOf;
        LocalDateTime endTime = session.getActualEndTime();
        long elapsedSeconds = 0;

        if (session.getSessionStatus() == SessionStatus.TERMINATED && endTime != null) {
            elapsedSeconds = Math.max(0, Duration.between(startTime, endTime).getSeconds());
            currentSoc = session.getFinalSocPercent() != null ? session.getFinalSocPercent() : Math.min(100.0, initialSoc + 45.0);
            energyDelivered = session.getEnergyDeliveredKwh();
            cost = session.getTotalAmount();
        } else {
            // Live active session computation
            elapsedSeconds = Math.max(0, Duration.between(startTime, asOf).getSeconds());
            // If just started (< 5 seconds), give small initial baseline
            if (elapsedSeconds < 5) elapsedSeconds = 5;

            double elapsedHours = elapsedSeconds / 3600.0;

            // Theoretical energy delivered with slight realistic transmission loss (95% efficiency)
            energyDelivered = Math.min(batteryCapacity * 0.95, ratedKw * elapsedHours * 0.95);
            // Minimum sensible step once underway
            if (energyDelivered < 0.05 && elapsedSeconds > 10) energyDelivered = 0.05;

            // SOC computation: initialSoc + % added
            double socAdded = (energyDelivered / batteryCapacity) * 100.0;
            currentSoc = Math.min(100.0, initialSoc + socAdded);

            // Cost calculation
            cost = priceKwh.multiply(BigDecimal.valueOf(energyDelivered)).setScale(2, RoundingMode.HALF_UP);
            if (cost.compareTo(BigDecimal.ZERO) == 0 && energyDelivered > 0.01) {
                cost = BigDecimal.valueOf(1.50);
            }
        }

        // Round values
        energyDelivered = Math.round(energyDelivered * 100.0) / 100.0;
        currentSoc = Math.round(currentSoc * 10.0) / 10.0;

        // Current real-time power (kW): rated power with gentle realistic grid variance
        double currentPowerKw = 0.0;
        if (session.getSessionStatus() == SessionStatus.STARTED) {
            double variance = 0.98 + (0.04 * Math.sin(elapsedSeconds * 0.1));
            // Taper charging speed above 80% SOC (standard Lithium-ion constant-voltage phase)
            if (currentSoc > 80.0) {
                double taperRatio = Math.max(0.20, (100.0 - currentSoc) / 20.0);
                currentPowerKw = ratedKw * taperRatio * variance;
            } else {
                currentPowerKw = ratedKw * variance;
            }
            currentPowerKw = Math.round(currentPowerKw * 10.0) / 10.0;
        }

        // Voltage and Amperage
        ConnectorType connector = charger != null ? charger.getConnectorType() : ConnectorType.TYPE_2;
        double voltage = (connector == ConnectorType.CCS_2 || connector == ConnectorType.CHADEMO) ? 400.0 : 230.0;
        double currentAmps = currentPowerKw > 0 ? Math.round((currentPowerKw * 1000.0 / voltage) * 10.0) / 10.0 : 0.0;

        // Battery Pack Temperature (ambient 30C + heat dissipation proportional to energy delivered)
        double temperature = Math.round((31.5 + Math.min(11.0, energyDelivered * 0.5)) * 10.0) / 10.0;

        // Remaining time to 80% (or 100%)
        double targetSoc = 80.0;
        if (currentSoc >= 80.0) targetSoc = 100.0;
        double remKwh = Math.max(0.0, (targetSoc - currentSoc) * batteryCapacity / 100.0);
        long remainingMinutes = currentPowerKw > 0 ? Math.round((remKwh / currentPowerKw) * 60.0) : 0;

        return SessionTelemetryDTO.builder()
                .id(session.getId())
                .bookingId(booking != null ? booking.getId() : null)
                .sessionStatus(session.getSessionStatus())
                .actualStartTime(startTime)
                .actualEndTime(endTime)
                .elapsedSeconds(elapsedSeconds)
                .remainingMinutes(remainingMinutes)
                .initialSocPercent(initialSoc)
                .currentSocPercent(currentSoc)
                .targetSocPercent(targetSoc)
                .energyDeliveredKwh(energyDelivered)
                .currentPowerKw(currentPowerKw)
                .voltageV(voltage)
                .currentAmps(currentAmps)
                .temperatureCelsius(temperature)
                .currentCost(cost)
                .pricePerKwh(priceKwh)
                .pricePerHour(priceHour)
                .chargerId(charger != null ? charger.getId() : null)
                .chargerTitle(charger != null ? charger.getTitle() : "Charge Buddy Station")
                .chargerAddress(charger != null ? charger.getAddress() : null)
                .chargerRatedKw(ratedKw)
                .connectorType(connector)
                .driverId(booking != null && booking.getDriver() != null ? booking.getDriver().getId() : null)
                .driverName(booking != null && booking.getDriver() != null ? booking.getDriver().getFullName() : "EV Driver")
                .vehicleModel(vehicle != null ? vehicle.getMakeModel() : "Tata Nexon EV")
                .vehicleRegNumber(vehicle != null ? vehicle.getRegNumber() : "TN-09 EV-2041")
                .batteryCapacityKwh(batteryCapacity)
                .hostId(charger != null && charger.getHost() != null ? charger.getHost().getId() : null)
                .hostName(charger != null && charger.getHost() != null ? charger.getHost().getFullName() : "Host")
                .hostPhone(charger != null && charger.getHost() != null ? charger.getHost().getPhoneNumber() : null)
                .checkinOtp(booking != null ? booking.getCheckinOtp() : "482917")
                .build();
    }
}
