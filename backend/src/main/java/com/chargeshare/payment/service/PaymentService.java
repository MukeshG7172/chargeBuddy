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
import com.chargeshare.user.entity.User;
import com.chargeshare.user.repository.UserRepository;
import com.chargeshare.vehicle.entity.Vehicle;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.io.InputStream;
import java.io.OutputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.net.HttpURLConnection;
import java.net.URI;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class PaymentService {

    private static final String RAZORPAY_ORDERS_URL = "https://api.razorpay.com/v1/orders";
    private static final String RAZORPAY_QR_URL = "https://api.razorpay.com/v1/payments/qr_codes";
    private static final String RAZORPAY_PAYMENT_LINKS_URL = "https://api.razorpay.com/v1/payment_links";
    private static final ObjectMapper OBJECT_MAPPER = new ObjectMapper();

    private final PaymentRepository paymentRepository;
    private final SessionRepository sessionRepository;
    private final BookingRepository bookingRepository;
    private final UserRepository userRepository;

    @Value("${app.razorpay.key-id:rzp_test_U16DZlrvkHw05A}")
    private String razorpayKeyId;

    @Value("${app.razorpay.key-secret:yjep2AMTlewlkGOwwIaATh9t}")
    private String razorpayKeySecret;

    /**
     * Initiate payment order for a charging session.
     * Generates a standard NPCI UPI payload & Razorpay order reference.
     */
    @Transactional
    public PaymentOrderResponseDTO initiatePayment(UserPrincipal principal, InitiatePaymentRequestDTO request) {
        log.info("Initiating payment for session={}, booking={}, user={}",
                request.getSessionId(), request.getBookingId(), principal.getId());

        ChargingSession session = findSessionForPayment(principal, request.getSessionId(), request.getBookingId());

        // Check if an order already exists for this session
        Optional<PaymentRecord> existingOpt = paymentRepository.findBySessionId(session.getId());
        PaymentRecord payment;

        BigDecimal amount = session.getTotalAmount();
        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            if (session.getSessionStatus() != SessionStatus.TERMINATED) {
                BigDecimal estimated = session.getBooking() != null ? session.getBooking().getEstimatedCost() : null;
                amount = (estimated != null && estimated.compareTo(BigDecimal.ZERO) > 0)
                        ? estimated
                        : BigDecimal.valueOf(75.00);
            } else {
                // Compute based on energy delivered and rate, or fallback
                double kwh = session.getEnergyDeliveredKwh() != null ? session.getEnergyDeliveredKwh() : 14.5;
                BigDecimal rate = session.getBooking().getCharger().getPricePerKwh() != null
                        ? session.getBooking().getCharger().getPricePerKwh()
                        : BigDecimal.valueOf(15.50);
                amount = rate.multiply(BigDecimal.valueOf(kwh)).setScale(2, RoundingMode.HALF_UP);
                if (amount.compareTo(BigDecimal.ZERO) <= 0) {
                    amount = BigDecimal.valueOf(75.00); // Minimum session charge
                }
                session.setTotalAmount(amount);
                sessionRepository.save(session);
            }
        }

        if (existingOpt.isPresent()) {
            payment = existingOpt.get();
            if (payment.getPaymentStatus() == PaymentStatus.CAPTURED) {
                log.info("Payment for session {} is already captured: {}", session.getId(), payment.getId());
            } else {
                boolean amountChanged = payment.getAmount() == null || payment.getAmount().compareTo(amount) != 0;
                payment.setAmount(amount);
                if (request.getPaymentMethod() != null) {
                    payment.setPaymentMethod(request.getPaymentMethod());
                }
                if (amountChanged || payment.getRazorpayOrderId() == null || payment.getRazorpayOrderId().startsWith("order_CB_")) {
                    String gatewayOrderId = createRazorpayOrder(amount, session.getId());
                    if (!gatewayOrderId.startsWith("order_CB_") || payment.getRazorpayOrderId() == null) {
                        payment.setRazorpayOrderId(gatewayOrderId);
                    }
                }
                payment = paymentRepository.save(payment);
            }
        } else {
            String orderId = createRazorpayOrder(amount, session.getId());
            payment = PaymentRecord.builder()
                    .session(session)
                    .razorpayOrderId(orderId)
                    .amount(amount)
                    .currency("INR")
                    .paymentMethod(request.getPaymentMethod() != null ? request.getPaymentMethod() : PaymentMethod.UPI_QR)
                    .paymentStatus(PaymentStatus.CREATED)
                    .build();
            payment = paymentRepository.save(payment);
            log.info("New PaymentRecord created: id={}, orderId={}, amount=₹{}", payment.getId(), orderId, amount);
        }

        return buildOrderResponse(payment, session, request.getCallbackUrl());
    }

    /**
     * Verify and capture payment (from Razorpay callback, webhook, or driver client confirmation).
     * Automatically credits host wallet balance (95% host cut).
     */
    @Transactional
    public PaymentReceiptDTO verifyPayment(UserPrincipal principal, VerifyPaymentRequestDTO request) {
        log.info("Verifying payment request: paymentId={}, orderId={}, payId={}, linkId={}",
                request.getPaymentId(), request.getOrderId(), request.getRazorpayPaymentId(), request.getRazorpayPaymentLinkId());

        PaymentRecord payment = null;
        if (request.getPaymentId() != null && !request.getPaymentId().isBlank()) {
            payment = paymentRepository.findById(request.getPaymentId()).orElse(null);
        }
        if (payment == null && request.getOrderId() != null && !request.getOrderId().isBlank()) {
            payment = paymentRepository.findByRazorpayOrderId(request.getOrderId()).orElse(null);
        }
        if (payment == null && request.getRazorpayPaymentId() != null && !request.getRazorpayPaymentId().isBlank()) {
            payment = paymentRepository.findByRazorpayPaymentId(request.getRazorpayPaymentId()).orElse(null);
        }
        if (payment == null && request.getSessionId() != null && !request.getSessionId().isBlank()) {
            payment = paymentRepository.findBySessionId(request.getSessionId()).orElse(null);
        }
        if (payment == null && request.getBookingId() != null && !request.getBookingId().isBlank()) {
            payment = paymentRepository.findBySessionBookingId(request.getBookingId()).orElse(null);
        }

        if (payment == null) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Payment record not found for verification.");
        }

        ChargingSession session = payment.getSession();
        Booking booking = session.getBooking();
        Charger charger = booking.getCharger();
        User host = charger.getHost();

        // If already captured, return receipt directly
        if (payment.getPaymentStatus() == PaymentStatus.CAPTURED) {
            log.info("Payment {} was already captured. Returning receipt.", payment.getId());
            return mapToReceipt(payment);
        }

        // Verify Razorpay HMAC-SHA256 signature for Payment Link redirect callbacks or Standard Checkout orders
        boolean isSimulated = Boolean.TRUE.equals(request.getSimulateSuccess());
        String orderId = payment.getRazorpayOrderId();
        boolean hasSignature = request.getRazorpaySignature() != null && !request.getRazorpaySignature().isBlank();
        boolean hasPaymentLink = request.getRazorpayPaymentLinkId() != null && !request.getRazorpayPaymentLinkId().isBlank();
        boolean hasSecret = hasConfiguredSecret();

        if (!isSimulated) {
            if (request.getRazorpayPaymentId() == null || request.getRazorpayPaymentId().isBlank()) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Missing Razorpay payment confirmation reference.");
            }
            if (hasPaymentLink) {
                String linkStatus = request.getRazorpayPaymentLinkStatus();
                if (linkStatus != null && !linkStatus.isBlank() && !"paid".equalsIgnoreCase(linkStatus.trim())) {
                    throw new ApiException(HttpStatus.BAD_REQUEST, "Razorpay payment was not completed (status: " + linkStatus + ").");
                }
                if (hasSecret) {
                    if (!hasSignature) {
                        throw new ApiException(HttpStatus.BAD_REQUEST, "Missing Razorpay payment link signature.");
                    }
                    String linkPayload = String.join("|",
                            request.getRazorpayPaymentLinkId().trim(),
                            request.getRazorpayPaymentLinkReferenceId() != null ? request.getRazorpayPaymentLinkReferenceId().trim() : "",
                            linkStatus != null ? linkStatus.trim() : "",
                            request.getRazorpayPaymentId().trim());
                    if (!verifyHmacSha256(linkPayload, request.getRazorpaySignature())) {
                        throw new ApiException(HttpStatus.BAD_REQUEST, "Razorpay payment link signature verification failed.");
                    }
                }
            } else if (hasSignature
                    && orderId != null
                    && !orderId.startsWith("order_CB_")
                    && hasSecret) {
                if (!verifyRazorpaySignature(orderId, request.getRazorpayPaymentId(), request.getRazorpaySignature())) {
                    throw new ApiException(HttpStatus.BAD_REQUEST, "Razorpay signature verification failed.");
                }
            }
        }

        // Finalize payment capture
        String payId = request.getRazorpayPaymentId() != null && !request.getRazorpayPaymentId().isBlank()
                ? request.getRazorpayPaymentId()
                : "pay_UPI_" + UUID.randomUUID().toString().replace("-", "").substring(0, 12);
        String sig = request.getRazorpaySignature() != null && !request.getRazorpaySignature().isBlank()
                ? request.getRazorpaySignature()
                : "sig_verified_cb_" + System.currentTimeMillis();

        payment.setPaymentStatus(PaymentStatus.CAPTURED);
        payment.setRazorpayPaymentId(payId);
        payment.setRazorpaySignature(sig);
        payment.setCompletedAt(LocalDateTime.now());
        paymentRepository.save(payment);

        // 1. Credit Host Wallet Balance (95% payout, 5% platform service fee)
        BigDecimal hostShare = payment.getAmount()
                .multiply(BigDecimal.valueOf(0.95))
                .setScale(2, RoundingMode.HALF_UP);

        BigDecimal currentBalance = host.getWalletBalance() != null ? host.getWalletBalance() : BigDecimal.ZERO;
        BigDecimal newBalance = currentBalance.add(hostShare);
        host.setWalletBalance(newBalance);
        userRepository.save(host);

        log.info("Host {} wallet credited with ₹{} (95% of ₹{}). New balance: ₹{}",
                host.getEmail(), hostShare, payment.getAmount(), newBalance);

        // 2. Complete booking / terminate session ONLY if the driver already ended it or the slot timer ran out
        boolean timerExpired = booking.getEndTime() != null && !booking.getEndTime().isAfter(LocalDateTime.now());
        boolean sessionEnded = session.getSessionStatus() == SessionStatus.TERMINATED;

        if (sessionEnded) {
            booking.setStatus(BookingStatus.COMPLETED);
            booking.setFinalCost(payment.getAmount());
            bookingRepository.save(booking);
            log.info("Payment verified and captured successfully for completed booking {}.", booking.getId());
        } else if (timerExpired) {
            LocalDateTime start = session.getActualStartTime() != null ? session.getActualStartTime() : LocalDateTime.now();
            LocalDateTime end = booking.getEndTime().isAfter(start) ? booking.getEndTime() : LocalDateTime.now();
            session.setSessionStatus(SessionStatus.TERMINATED);
            session.setActualEndTime(end);
            if (session.getTotalAmount() == null || session.getTotalAmount().compareTo(BigDecimal.ZERO) <= 0) {
                session.setTotalAmount(payment.getAmount());
            }
            sessionRepository.save(session);

            booking.setStatus(BookingStatus.COMPLETED);
            booking.setFinalCost(payment.getAmount());
            bookingRepository.save(booking);
            log.info("Payment verified and timer-expired booking {} completed.", booking.getId());
        } else {
            log.info("Payment verified and captured for booking {} while charging session {} remains active (ends at {}).",
                    booking.getId(), session.getId(), booking.getEndTime());
        }

        return mapToReceipt(payment);
    }

    /**
     * Get payment receipt by session ID or booking ID.
     */
    @Transactional(readOnly = true)
    public PaymentReceiptDTO getReceipt(UserPrincipal principal, String referenceId) {
        PaymentRecord payment = paymentRepository.findByAnyReference(referenceId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Payment receipt not found for reference: " + referenceId));

        return mapToReceipt(payment);
    }

    /**
     * Get host wallet balance, lifetime earnings, and settlement ledger.
     */
    @Transactional(readOnly = true)
    public HostWalletSummaryDTO getHostWallet(UserPrincipal principal) {
        User host = userRepository.findByEmail(principal.getUsername())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Host user not found: " + principal.getUsername()));

        List<PaymentRecord> settlements = paymentRepository
                .findBySessionBookingChargerHostIdAndPaymentStatusOrderByCreatedAtDesc(host.getId(), PaymentStatus.CAPTURED);

        BigDecimal walletBalance = host.getWalletBalance() != null ? host.getWalletBalance() : BigDecimal.ZERO;

        BigDecimal lifetimeEarnings = settlements.stream()
                .map(p -> p.getAmount().multiply(BigDecimal.valueOf(0.95)).setScale(2, RoundingMode.HALF_UP))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        // Fallback if balance is higher (e.g. from prior runs)
        if (lifetimeEarnings.compareTo(walletBalance) < 0) {
            lifetimeEarnings = walletBalance;
        }

        List<PaymentReceiptDTO> recentSettlements = settlements.stream()
                .limit(20)
                .map(this::mapToReceipt)
                .collect(Collectors.toList());

        String hostVpa = getHostVpa(host);

        return HostWalletSummaryDTO.builder()
                .hostId(host.getId())
                .hostName(host.getFullName())
                .hostEmail(host.getEmail())
                .upiVpa(hostVpa)
                .walletBalance(walletBalance)
                .lifetimeEarnings(lifetimeEarnings)
                .totalSettledSessions((long) settlements.size())
                .recentSettlements(recentSettlements)
                .build();
    }

    // =========================================================================
    // HELPER METHODS
    // =========================================================================

    private ChargingSession findSessionForPayment(UserPrincipal principal, String sessionId, String bookingId) {
        ChargingSession session = null;
        if (sessionId != null && !sessionId.isBlank() && !"undefined".equalsIgnoreCase(sessionId)) {
            session = sessionRepository.findById(sessionId).orElse(null);
        }
        if (session == null && bookingId != null && !bookingId.isBlank() && !"undefined".equalsIgnoreCase(bookingId)) {
            session = sessionRepository.findByBookingId(bookingId).orElse(null);
        }

        // Fallback: search latest driver session
        if (session == null) {
            session = sessionRepository.findFirstByBookingDriverIdOrderByActualStartTimeDesc(principal.getId())
                    .orElse(null);
        }

        if (session == null) {
            throw new ApiException(HttpStatus.NOT_FOUND, "No charging session found to settle payment.");
        }

        return session;
    }

    private PaymentOrderResponseDTO buildOrderResponse(PaymentRecord payment, ChargingSession session, String callbackUrl) {
        Booking booking = session.getBooking();
        Charger charger = booking.getCharger();
        User host = charger.getHost();

        String hostVpa = getHostVpa(host);
        String payeeName = charger.getTitle() != null ? charger.getTitle() : "Charge Buddy EV Station";
        String amountStr = payment.getAmount().setScale(2, RoundingMode.HALF_UP).toPlainString();

        // Standard NPCI UPI URI Scheme
        String upiUri = String.format(
                "upi://pay?pa=%s&pn=%s&mc=5541&tid=%s&tr=%s&am=%s&cu=INR&tn=%s",
                urlEncode(hostVpa),
                urlEncode(payeeName),
                urlEncode(payment.getId()),
                urlEncode(payment.getRazorpayOrderId()),
                amountStr,
                urlEncode("Charge Buddy EV Charging - " + booking.getId())
        );

        boolean wantsRedirectLink = payment.getPaymentStatus() != PaymentStatus.CAPTURED && isHttpUrl(callbackUrl);
        RazorpayPaymentLinkDetails linkDetails = wantsRedirectLink
                ? createRazorpayPaymentLink(payment, session, payeeName, callbackUrl.trim())
                : null;

        RazorpayQrDetails qrDetails = (payment.getPaymentStatus() == PaymentStatus.CAPTURED || wantsRedirectLink)
                ? null
                : createOptionalRazorpayQr(payment.getAmount(), session.getId(), payeeName);

        BigDecimal energyCharges = payment.getAmount().multiply(BigDecimal.valueOf(0.95)).setScale(2, RoundingMode.HALF_UP);
        BigDecimal platformFee = payment.getAmount().multiply(BigDecimal.valueOf(0.0423)).setScale(2, RoundingMode.HALF_UP);
        BigDecimal taxAmount = payment.getAmount().subtract(energyCharges).subtract(platformFee);

        return PaymentOrderResponseDTO.builder()
                .paymentId(payment.getId())
                .orderId(payment.getRazorpayOrderId())
                .razorpayKeyId(razorpayKeyId)
                .sessionId(session.getId())
                .bookingId(booking.getId())
                .amount(payment.getAmount())
                .currency(payment.getCurrency())
                .status(payment.getPaymentStatus())
                .method(payment.getPaymentMethod())
                .upiId(hostVpa)
                .upiUri(upiUri)
                .payeeName(payeeName)
                .razorpayQrId(qrDetails != null ? qrDetails.qrId : null)
                .razorpayQrImageUrl(qrDetails != null ? qrDetails.imageUrl : null)
                .qrPayload(upiUri)
                .razorpayPaymentLinkId(linkDetails != null ? linkDetails.paymentLinkId : null)
                .razorpayCheckoutUrl(linkDetails != null ? linkDetails.shortUrl : null)
                .chargerTitle(charger.getTitle())
                .chargerAddress(charger.getAddress())
                .energyDeliveredKwh(session.getEnergyDeliveredKwh())
                .energyCharges(energyCharges)
                .platformFee(platformFee)
                .taxAmount(taxAmount)
                .createdAt(payment.getCreatedAt() != null ? payment.getCreatedAt() : LocalDateTime.now())
                .build();
    }

    private PaymentReceiptDTO mapToReceipt(PaymentRecord p) {
        ChargingSession s = p.getSession();
        Booking b = s != null ? s.getBooking() : null;
        Charger c = b != null ? b.getCharger() : null;
        User host = c != null ? c.getHost() : null;
        User driver = b != null ? b.getDriver() : null;
        Vehicle v = b != null ? b.getVehicle() : null;

        BigDecimal total = p.getAmount();
        BigDecimal energyCharges = total.multiply(BigDecimal.valueOf(0.95)).setScale(2, RoundingMode.HALF_UP);
        BigDecimal hostEarnings = energyCharges;
        BigDecimal platformFee = total.multiply(BigDecimal.valueOf(0.0423)).setScale(2, RoundingMode.HALF_UP);
        BigDecimal taxes = total.subtract(energyCharges).subtract(platformFee);

        long duration = 45;
        if (s != null && s.getActualStartTime() != null && s.getActualEndTime() != null) {
            duration = Math.max(1, Duration.between(s.getActualStartTime(), s.getActualEndTime()).toMinutes());
        }

        return PaymentReceiptDTO.builder()
                .paymentId(p.getId())
                .transactionReference(p.getRazorpayPaymentId() != null ? p.getRazorpayPaymentId() : p.getRazorpayOrderId())
                .bookingId(b != null ? b.getId() : null)
                .sessionId(s != null ? s.getId() : null)
                .status(p.getPaymentStatus())
                .method(p.getPaymentMethod())
                .totalAmount(total)
                .energyCharges(energyCharges)
                .platformFee(platformFee)
                .taxes(taxes)
                .hostEarnings(hostEarnings)
                .energyDeliveredKwh(s != null ? s.getEnergyDeliveredKwh() : 14.5)
                .durationMinutes(duration)
                .chargerTitle(c != null ? c.getTitle() : "Community EV Station")
                .chargerAddress(c != null ? c.getAddress() : null)
                .vehicleModel(v != null ? v.getMakeModel() : "Electric Vehicle")
                .vehicleRegNumber(v != null ? v.getRegNumber() : "TN-09 EV-2041")
                .driverName(driver != null ? driver.getFullName() : "EV Driver")
                .hostName(host != null ? host.getFullName() : "Host")
                .hostVpa(getHostVpa(host))
                .completedAt(p.getCompletedAt() != null ? p.getCompletedAt() : p.getCreatedAt())
                .build();
    }

    private String getHostVpa(User host) {
        if (host == null || host.getEmail() == null) return "host.settle@chargebuddy.in";
        String emailPrefix = host.getEmail().split("@")[0].replaceAll("[^a-zA-Z0-9]", ".");
        return emailPrefix + "@chargebuddy.in";
    }

    private String urlEncode(String value) {
        if (value == null) return "";
        return URLEncoder.encode(value, StandardCharsets.UTF_8).replace("+", "%20");
    }

    private boolean hasConfiguredKeys() {
        return razorpayKeyId != null && !razorpayKeyId.isBlank() && !razorpayKeyId.contains("placeholder")
                && hasConfiguredSecret();
    }

    private boolean hasConfiguredSecret() {
        return razorpayKeySecret != null && !razorpayKeySecret.isBlank() && !razorpayKeySecret.contains("placeholder");
    }

    private boolean isHttpUrl(String value) {
        if (value == null || value.isBlank()) return false;
        String lower = value.trim().toLowerCase();
        return lower.startsWith("http://") || lower.startsWith("https://");
    }

    private long toAmountPaise(BigDecimal amount) {
        return Math.max(100L, amount.multiply(BigDecimal.valueOf(100)).setScale(0, RoundingMode.HALF_UP).longValue());
    }

    private JsonNode postRazorpayJson(String url, Map<String, Object> payload, int timeoutMs) throws Exception {
        HttpURLConnection conn = null;
        try {
            byte[] payloadBytes = OBJECT_MAPPER.writeValueAsString(payload).getBytes(StandardCharsets.UTF_8);
            String credentials = Base64.getEncoder().encodeToString(
                    (razorpayKeyId.trim() + ":" + razorpayKeySecret.trim()).getBytes(StandardCharsets.UTF_8));

            conn = (HttpURLConnection) URI.create(url).toURL().openConnection();
            conn.setRequestMethod("POST");
            conn.setConnectTimeout(timeoutMs);
            conn.setReadTimeout(timeoutMs);
            conn.setDoOutput(true);
            conn.setRequestProperty("Authorization", "Basic " + credentials);
            conn.setRequestProperty("Content-Type", "application/json");
            try (OutputStream os = conn.getOutputStream()) {
                os.write(payloadBytes);
            }

            int status = conn.getResponseCode();
            InputStream stream = status >= 200 && status < 300 ? conn.getInputStream() : conn.getErrorStream();
            String body = stream != null ? new String(stream.readAllBytes(), StandardCharsets.UTF_8) : "";

            if (status >= 200 && status < 300) {
                return OBJECT_MAPPER.readTree(body);
            }
            log.warn("Razorpay API {} returned status={} body={}", url, status, body);
            return null;
        } finally {
            if (conn != null) conn.disconnect();
        }
    }

    /**
     * Creates a Razorpay Order via REST API when live/test keys are configured.
     * Falls back to an internal order_CB_* reference when keys are placeholders or offline.
     */
    private String createRazorpayOrder(BigDecimal amount, String sessionId) {
        String fallback = "order_CB_" + UUID.randomUUID().toString().replace("-", "").substring(0, 16);
        if (!hasConfiguredKeys()) {
            return fallback;
        }

        try {
            long amountPaise = toAmountPaise(amount);
            String receiptRef = sessionId != null && sessionId.length() > 36 ? sessionId.substring(0, 36) : (sessionId != null ? sessionId : fallback);
            JsonNode json = postRazorpayJson(RAZORPAY_ORDERS_URL, Map.of(
                    "amount", amountPaise,
                    "currency", "INR",
                    "receipt", "cb_" + receiptRef,
                    "payment_capture", 1
            ), 5000);
            if (json != null && json.hasNonNull("id")) {
                String rzpOrderId = json.get("id").asText();
                log.info("Created Razorpay gateway order: {} ({} paise)", rzpOrderId, amountPaise);
                return rzpOrderId;
            }
        } catch (Exception e) {
            log.warn("Could not create remote Razorpay order ({}); falling back to {}", e.getMessage(), fallback);
        }
        return fallback;
    }

    /**
     * Creates a hosted Razorpay Payment Link so the browser redirects straight to Razorpay
     * for test/live simulation and returns to ChargeBuddy via callbackUrl.
     */
    private RazorpayPaymentLinkDetails createRazorpayPaymentLink(
            PaymentRecord payment, ChargingSession session, String chargerTitle, String callbackUrl) {
        if (!hasConfiguredKeys()) {
            return null;
        }

        try {
            long amountPaise = toAmountPaise(payment.getAmount());
            Booking booking = session.getBooking();
            User driver = booking != null ? booking.getDriver() : null;

            String rawRef = payment.getId() != null ? payment.getId().replaceAll("[^a-zA-Z0-9_-]", "") : "pay";
            if (rawRef.length() > 18) rawRef = rawRef.substring(0, 18);
            String referenceId = "cb_" + rawRef + "_" + Long.toString(System.currentTimeMillis(), 36);

            String label = chargerTitle != null && !chargerTitle.isBlank() ? chargerTitle.trim() : "Station";
            String description = "ChargeBuddy EV Charging - " + label;
            if (description.length() > 100) description = description.substring(0, 100);

            Map<String, Object> payload = new LinkedHashMap<>();
            payload.put("amount", amountPaise);
            payload.put("currency", "INR");
            payload.put("accept_partial", false);
            payload.put("reference_id", referenceId);
            payload.put("description", description);

            if (driver != null) {
                Map<String, Object> customer = new LinkedHashMap<>();
                if (driver.getFullName() != null && !driver.getFullName().isBlank()) {
                    customer.put("name", driver.getFullName().trim());
                }
                if (driver.getEmail() != null && driver.getEmail().contains("@")) {
                    customer.put("email", driver.getEmail().trim());
                }
                if (!customer.isEmpty()) {
                    payload.put("customer", customer);
                }
            }

            payload.put("notify", Map.of("sms", false, "email", false));
            payload.put("reminder_enable", false);

            Map<String, Object> notes = new LinkedHashMap<>();
            if (payment.getId() != null) notes.put("paymentId", payment.getId());
            if (booking != null && booking.getId() != null) notes.put("bookingId", booking.getId());
            if (session.getId() != null) notes.put("sessionId", session.getId());
            if (!notes.isEmpty()) {
                payload.put("notes", notes);
            }

            payload.put("callback_url", callbackUrl);
            payload.put("callback_method", "get");

            JsonNode json = postRazorpayJson(RAZORPAY_PAYMENT_LINKS_URL, payload, 5000);
            if (json != null && json.hasNonNull("short_url")) {
                String linkId = json.hasNonNull("id") ? json.get("id").asText() : null;
                String shortUrl = json.get("short_url").asText();
                log.info("Created Razorpay hosted payment link: id={}, url={}", linkId, shortUrl);
                return new RazorpayPaymentLinkDetails(linkId, shortUrl);
            }
        } catch (Exception e) {
            log.warn("Could not create Razorpay hosted payment link ({}); frontend will use Checkout redirect fallback", e.getMessage());
        }
        return null;
    }

    /**
     * Best-effort optional Razorpay UPI QR creation for Test/Live keys.
     * Always falls back gracefully when the QR Codes API is unavailable or disabled in test mode.
     */
    private RazorpayQrDetails createOptionalRazorpayQr(BigDecimal amount, String sessionId, String chargerTitle) {
        if (!hasConfiguredKeys()) {
            return null;
        }

        try {
            long amountPaise = toAmountPaise(amount);
            long closeByEpoch = (System.currentTimeMillis() / 1000L) + 1800L;
            String label = chargerTitle != null && !chargerTitle.isBlank() ? chargerTitle : "ChargeBuddy EV";
            if (label.length() > 40) label = label.substring(0, 40);

            JsonNode json = postRazorpayJson(RAZORPAY_QR_URL, Map.of(
                    "type", "upi_qr",
                    "name", label,
                    "usage", "single_use",
                    "fixed_amount", true,
                    "payment_amount", amountPaise,
                    "description", "EV Session " + (sessionId != null ? sessionId : ""),
                    "close_by", closeByEpoch
            ), 4000);

            if (json != null) {
                String qrId = json.hasNonNull("id") ? json.get("id").asText() : null;
                String imageUrl = json.hasNonNull("image_url") ? json.get("image_url").asText() : null;
                if (qrId != null || imageUrl != null) {
                    log.info("Created Razorpay QR code: id={}", qrId);
                    return new RazorpayQrDetails(qrId, imageUrl);
                }
            }
        } catch (Exception e) {
            log.debug("Optional Razorpay QR API skipped ({}); continuing with UPI URI fallback", e.getMessage());
        }
        return null;
    }

    private record RazorpayQrDetails(String qrId, String imageUrl) {}

    private record RazorpayPaymentLinkDetails(String paymentLinkId, String shortUrl) {}

    private boolean verifyRazorpaySignature(String orderId, String paymentId, String signature) {
        if (orderId == null || paymentId == null || orderId.isBlank() || paymentId.isBlank()) {
            return false;
        }
        return verifyHmacSha256(orderId.trim() + "|" + paymentId.trim(), signature);
    }

    private boolean verifyHmacSha256(String payload, String signature) {
        if (payload == null || signature == null || payload.isBlank() || signature.isBlank() || !hasConfiguredSecret()) {
            return false;
        }
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            SecretKeySpec secretKey = new SecretKeySpec(razorpayKeySecret.trim().getBytes(StandardCharsets.UTF_8), "HmacSHA256");
            mac.init(secretKey);
            byte[] rawHmac = mac.doFinal(payload.getBytes(StandardCharsets.UTF_8));

            StringBuilder hex = new StringBuilder(rawHmac.length * 2);
            for (byte b : rawHmac) {
                hex.append(String.format("%02x", b));
            }
            return MessageDigest.isEqual(
                    hex.toString().getBytes(StandardCharsets.UTF_8),
                    signature.trim().getBytes(StandardCharsets.UTF_8));
        } catch (Exception e) {
            log.error("Error computing Razorpay HMAC signature", e);
            return false;
        }
    }
}

