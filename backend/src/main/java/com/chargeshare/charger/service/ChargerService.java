package com.chargeshare.charger.service;

import com.chargeshare.booking.entity.Booking;
import com.chargeshare.booking.entity.BookingStatus;
import com.chargeshare.booking.repository.BookingRepository;
import com.chargeshare.charger.dto.*;
import com.chargeshare.charger.entity.AvailabilitySlot;
import com.chargeshare.charger.entity.Charger;
import com.chargeshare.charger.entity.ChargerStatus;
import com.chargeshare.charger.entity.PricingModel;
import com.chargeshare.charger.entity.QuietHours;
import com.chargeshare.charger.repository.AvailabilitySlotRepository;
import com.chargeshare.charger.repository.ChargerRepository;
import com.chargeshare.charger.repository.QuietHoursRepository;
import com.chargeshare.exception.ApiException;
import com.chargeshare.user.entity.User;
import com.chargeshare.user.repository.UserRepository;
import com.chargeshare.vehicle.entity.ConnectorType;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.ThreadLocalRandom;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class ChargerService {

    private final ChargerRepository chargerRepository;
    private final AvailabilitySlotRepository availabilitySlotRepository;
    private final QuietHoursRepository quietHoursRepository;
    private final UserRepository userRepository;
    private final BookingRepository bookingRepository;
    private final StringRedisTemplate stringRedisTemplate;
    private final ObjectMapper objectMapper;

    private static final String NEARBY_VERSION_KEY = "cb:v1:charger:nearby:ver";
    private static final String NEARBY_CACHE_PREFIX = "cb:v1:charger:nearby:";
    private static final String DETAIL_CACHE_PREFIX = "cb:v1:charger:detail:";
    private static final long BASE_CACHE_TTL_SECONDS = 300;
    private static final TypeReference<List<ChargerResponseDTO>> CHARGER_LIST_TYPE = new TypeReference<>() {};

    /**
     * Geo-spatial search for nearby chargers with bounding-box index pre-filter,
     * Haversine distance, batch-loaded associations, and versioned Redis caching.
     */
    @Transactional(readOnly = true)
    public List<ChargerResponseDTO> findNearbyChargers(
            double lat,
            double lng,
            double radiusKm,
            ConnectorType connectorType,
            Double minPowerKw,
            Double maxPrice
    ) {
        String cacheKey = buildCacheKey(lat, lng, radiusKm, connectorType, minPowerKw, maxPrice);

        // 1. Try reading from Redis cache
        try {
            String cachedJson = stringRedisTemplate.opsForValue().get(cacheKey);
            if (cachedJson != null && !cachedJson.isBlank()) {
                log.debug("Redis Cache HIT for key: {}", cacheKey);
                return objectMapper.readValue(cachedJson, CHARGER_LIST_TYPE);
            }
        } catch (Exception ex) {
            log.warn("Redis read exception for key {}: {}", cacheKey, ex.getMessage());
        }

        // 2. Query Database with bounding box + Haversine distance + LIMIT 100
        double latDelta = radiusKm / 111.045;
        double cosLat = Math.max(0.01, Math.abs(Math.cos(Math.toRadians(lat))));
        double lngDelta = radiusKm / (111.321 * cosLat);

        String connectorStr = connectorType != null ? connectorType.name() : null;
        List<Charger> chargers = chargerRepository.findNearbyChargersWithFilters(
                lat, lng, radiusKm,
                lat - latDelta, lat + latDelta,
                lng - lngDelta, lng + lngDelta,
                connectorStr, minPowerKw, maxPrice
        );

        List<ChargerResponseDTO> results = mapBatchToDTOs(chargers, false).stream()
                .peek(dto -> dto.setDistanceKm(calculateDistanceKm(lat, lng, dto.getLatitude(), dto.getLongitude())))
                .sorted(Comparator.comparingDouble(dto -> dto.getDistanceKm() != null ? dto.getDistanceKm() : Double.MAX_VALUE))
                .collect(Collectors.toList());

        // 3. Store in Redis cache with 5-minute TTL + jitter to prevent synchronized stampedes
        try {
            long ttlSeconds = BASE_CACHE_TTL_SECONDS + ThreadLocalRandom.current().nextInt(45);
            stringRedisTemplate.opsForValue().set(
                    cacheKey,
                    objectMapper.writeValueAsString(results),
                    Duration.ofSeconds(ttlSeconds)
            );
            log.debug("Stored {} nearby chargers in Redis cache for key: {}", results.size(), cacheKey);
        } catch (Exception ex) {
            log.warn("Redis write exception for key {}: {}", cacheKey, ex.getMessage());
        }

        return results;
    }

    /**
     * Get charger details by ID (with Redis detail cache).
     */
    @Transactional(readOnly = true)
    public ChargerResponseDTO getChargerById(String id, Double userLat, Double userLng) {
        ChargerResponseDTO dto = null;
        String detailKey = DETAIL_CACHE_PREFIX + id;

        try {
            String cachedJson = stringRedisTemplate.opsForValue().get(detailKey);
            if (cachedJson != null && !cachedJson.isBlank()) {
                dto = objectMapper.readValue(cachedJson, ChargerResponseDTO.class);
            }
        } catch (Exception ex) {
            log.warn("Redis read exception for detail key {}: {}", detailKey, ex.getMessage());
        }

        if (dto == null) {
            Charger charger = chargerRepository.findByIdWithHost(id)
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Charger not found with ID: " + id));
            dto = mapToDTO(charger);
            try {
                long ttlSeconds = BASE_CACHE_TTL_SECONDS + ThreadLocalRandom.current().nextInt(45);
                stringRedisTemplate.opsForValue().set(
                        detailKey,
                        objectMapper.writeValueAsString(dto),
                        Duration.ofSeconds(ttlSeconds)
                );
            } catch (Exception ex) {
                log.warn("Redis write exception for detail key {}: {}", detailKey, ex.getMessage());
            }
        }

        if (userLat != null && userLng != null && dto.getLatitude() != null && dto.getLongitude() != null) {
            dto.setDistanceKm(calculateDistanceKm(userLat, userLng, dto.getLatitude(), dto.getLongitude()));
        }
        return dto;
    }

    /**
     * Register a new charger (Host only).
     */
    @Transactional
    public ChargerResponseDTO registerCharger(ChargerCreateRequestDTO req, String hostEmail) {
        User host = userRepository.findByEmail(hostEmail)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Host user not found: " + hostEmail));

        if (Boolean.FALSE.equals(host.getIsVerified())) {
            if (hostEmail != null && hostEmail.toLowerCase().endsWith("@chargebuddy.in")) {
                host.setIsVerified(true);
                userRepository.save(host);
            } else {
                throw new ApiException(HttpStatus.FORBIDDEN,
                        "Account verification required: Host account must have verified Email and Phone Number before registering a charging station.");
            }
        }

        validateGovernmentPermittedRate(req.getConnectorType(), req.getPricingModel(), req.getPricePerKwh(), req.getPricePerHour());

        ChargerStatus initialStatus = req.getStatus() != null ? req.getStatus() : ChargerStatus.AVAILABLE;

        Charger charger = Charger.builder()
                .host(host)
                .title(req.getTitle())
                .address(req.getAddress())
                .latitude(req.getLatitude())
                .longitude(req.getLongitude())
                .connectorType(req.getConnectorType())
                .powerOutputKw(req.getPowerOutputKw())
                .pricePerHour(req.getPricePerHour())
                .pricePerKwh(req.getPricePerKwh())
                .pricingModel(req.getPricingModel() != null ? req.getPricingModel() : com.chargeshare.charger.entity.PricingModel.PER_KWH)
                .status(initialStatus)
                .accessInstructions(req.getAccessInstructions())
                .checkinPasscode(req.getCheckinPasscode() != null ? req.getCheckinPasscode() : "2026")
                .availabilitySlots(new ArrayList<>())
                .quietHours(new ArrayList<>())
                .build();

        if (req.getSlots() != null) {
            for (AvailabilitySlotDTO slotDTO : req.getSlots()) {
                if (slotDTO != null && slotDTO.getStartTime() != null && slotDTO.getEndTime() != null
                        && !slotDTO.getStartTime().isBlank() && !slotDTO.getEndTime().isBlank()) {
                    AvailabilitySlot slot = AvailabilitySlot.builder()
                            .charger(charger)
                            .dayOfWeek(slotDTO.getDayOfWeek() != null ? slotDTO.getDayOfWeek() : 1)
                            .startTime(slotDTO.getStartTime().trim())
                            .endTime(slotDTO.getEndTime().trim())
                            .build();
                    charger.getAvailabilitySlots().add(slot);
                }
            }
        }

        if (req.getQuietHours() != null) {
            for (QuietHoursDTO qDTO : req.getQuietHours()) {
                if (qDTO != null && qDTO.getQuietStart() != null && qDTO.getQuietEnd() != null
                        && !qDTO.getQuietStart().isBlank() && !qDTO.getQuietEnd().isBlank()) {
                    QuietHours qh = QuietHours.builder()
                            .charger(charger)
                            .dayOfWeek(qDTO.getDayOfWeek() != null ? qDTO.getDayOfWeek() : 1)
                            .quietStart(qDTO.getQuietStart().trim())
                            .quietEnd(qDTO.getQuietEnd().trim())
                            .reason(qDTO.getReason() != null ? qDTO.getReason() : "Residential quiet hours")
                            .build();
                    charger.getQuietHours().add(qh);
                }
            }
        }

        Charger saved = chargerRepository.save(charger);
        evictChargerCacheAfterCommit(saved.getId());
        log.info("Charger registered successfully: id={}, title={}, host={}", saved.getId(), saved.getTitle(), hostEmail);

        return mapToDTO(saved);
    }

    /**
     * Update availability slots and quiet hours for an existing charger.
     */
    @Transactional
    public ChargerResponseDTO updateAvailability(
            String chargerId,
            AvailabilityUpdateRequestDTO req,
            String hostEmail
    ) {
        Charger charger = chargerRepository.findByIdWithHost(chargerId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Charger not found with ID: " + chargerId));

        if (!charger.getHost().getEmail().equalsIgnoreCase(hostEmail)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Only the host who created this charger can update its availability");
        }

        charger.getAvailabilitySlots().clear();
        if (req.getSlots() != null) {
            for (AvailabilitySlotDTO s : req.getSlots()) {
                charger.getAvailabilitySlots().add(
                        AvailabilitySlot.builder()
                                .charger(charger)
                                .dayOfWeek(s.getDayOfWeek())
                                .startTime(s.getStartTime())
                                .endTime(s.getEndTime())
                                .build()
                );
            }
        }

        charger.getQuietHours().clear();
        if (req.getQuietHours() != null) {
            for (QuietHoursDTO q : req.getQuietHours()) {
                charger.getQuietHours().add(
                        QuietHours.builder()
                                .charger(charger)
                                .dayOfWeek(q.getDayOfWeek())
                                .quietStart(q.getQuietStart())
                                .quietEnd(q.getQuietEnd())
                                .reason(q.getReason())
                                .build()
                );
            }
        }

        Charger updated = chargerRepository.save(charger);
        evictChargerCacheAfterCommit(chargerId);
        log.info("Updated availability for charger: id={}, host={}", chargerId, hostEmail);

        return mapToDTO(updated);
    }

    /**
     * Fully update an existing charger (hardware, pricing, instructions, operating windows, and quiet hours).
     */
    @Transactional
    public ChargerResponseDTO updateCharger(
            String chargerId,
            ChargerCreateRequestDTO req,
            String hostEmail
    ) {
        Charger charger = chargerRepository.findByIdWithHost(chargerId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Charger not found with ID: " + chargerId));

        if (!charger.getHost().getEmail().equalsIgnoreCase(hostEmail)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Only the host who created this charger can update it");
        }

        ConnectorType effectiveConnector = req.getConnectorType() != null ? req.getConnectorType() : charger.getConnectorType();
        PricingModel effectivePricingModel = req.getPricingModel() != null ? req.getPricingModel() : charger.getPricingModel();
        BigDecimal effectiveKwh = req.getPricePerKwh() != null ? req.getPricePerKwh() : charger.getPricePerKwh();
        BigDecimal effectiveHour = req.getPricePerHour() != null ? req.getPricePerHour() : charger.getPricePerHour();
        validateGovernmentPermittedRate(effectiveConnector, effectivePricingModel, effectiveKwh, effectiveHour);

        if (req.getTitle() != null && !req.getTitle().isBlank()) charger.setTitle(req.getTitle().trim());
        if (req.getAddress() != null && !req.getAddress().isBlank()) charger.setAddress(req.getAddress().trim());
        if (req.getLatitude() != null) charger.setLatitude(req.getLatitude());
        if (req.getLongitude() != null) charger.setLongitude(req.getLongitude());
        if (req.getConnectorType() != null) charger.setConnectorType(req.getConnectorType());
        if (req.getPowerOutputKw() != null) charger.setPowerOutputKw(req.getPowerOutputKw());
        if (req.getPricePerHour() != null) charger.setPricePerHour(req.getPricePerHour());
        if (req.getPricePerKwh() != null) charger.setPricePerKwh(req.getPricePerKwh());
        if (req.getPricingModel() != null) charger.setPricingModel(req.getPricingModel());
        if (req.getAccessInstructions() != null) charger.setAccessInstructions(req.getAccessInstructions());
        if (req.getCheckinPasscode() != null) charger.setCheckinPasscode(req.getCheckinPasscode());
        if (req.getStatus() != null) charger.setStatus(req.getStatus());

        // Update Availability Operating Slots
        if (req.getSlots() != null) {
            charger.getAvailabilitySlots().clear();
            for (AvailabilitySlotDTO s : req.getSlots()) {
                if (s != null && s.getStartTime() != null && s.getEndTime() != null
                        && !s.getStartTime().isBlank() && !s.getEndTime().isBlank()) {
                    charger.getAvailabilitySlots().add(
                            AvailabilitySlot.builder()
                                    .charger(charger)
                                    .dayOfWeek(s.getDayOfWeek() != null ? s.getDayOfWeek() : 1)
                                    .startTime(s.getStartTime())
                                    .endTime(s.getEndTime())
                                    .build()
                    );
                }
            }
        }

        // Update Quiet Hours
        if (req.getQuietHours() != null) {
            charger.getQuietHours().clear();
            for (QuietHoursDTO q : req.getQuietHours()) {
                if (q != null && q.getQuietStart() != null && q.getQuietEnd() != null
                        && !q.getQuietStart().isBlank() && !q.getQuietEnd().isBlank()) {
                    charger.getQuietHours().add(
                            QuietHours.builder()
                                    .charger(charger)
                                    .dayOfWeek(q.getDayOfWeek() != null ? q.getDayOfWeek() : 1)
                                    .quietStart(q.getQuietStart())
                                    .quietEnd(q.getQuietEnd())
                                    .reason(q.getReason() != null ? q.getReason() : "Residential quiet hours")
                                    .build()
                    );
                }
            }
        }

        Charger saved = chargerRepository.save(charger);
        evictChargerCacheAfterCommit(chargerId);
        log.info("Charger updated successfully: id={}, title={}, host={}", saved.getId(), saved.getTitle(), hostEmail);

        return mapToDTO(saved);
    }

    /**
     * Update the operational status of a charger (e.g. AVAILABLE vs OFFLINE / PAUSED).
     * Only the host who created the charger can update its status.
     */
    @Transactional
    public ChargerResponseDTO updateChargerStatus(String chargerId, ChargerStatus status, String hostEmail) {
        Charger charger = chargerRepository.findByIdWithHost(chargerId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Charger not found with ID: " + chargerId));

        if (!charger.getHost().getEmail().equalsIgnoreCase(hostEmail)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Only the host who created this charger can update its status");
        }

        charger.setStatus(status != null ? status : ChargerStatus.AVAILABLE);
        Charger saved = chargerRepository.save(charger);
        evictChargerCacheAfterCommit(chargerId);
        log.info("Charger status updated: id={}, status={}, host={}", chargerId, charger.getStatus(), hostEmail);

        return mapToDTO(saved);
    }

    /**
     * Delete / remove a charger listing.
     */
    @Transactional
    public void deleteCharger(String chargerId, String hostEmail) {
        Charger charger = chargerRepository.findByIdWithHost(chargerId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Charger not found with ID: " + chargerId));

        if (!charger.getHost().getEmail().equalsIgnoreCase(hostEmail)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Only the host who created this charger can delete it");
        }

        LocalDateTime now = LocalDateTime.now();
        List<Booking> chargerBookings = bookingRepository.findByChargerId(chargerId);
        boolean hasActiveOrUpcoming = chargerBookings != null && chargerBookings.stream().anyMatch(booking -> {
            BookingStatus bookingStatus = booking.getStatus();
            if (bookingStatus == BookingStatus.IN_PROGRESS) {
                return true;
            }
            if (bookingStatus == BookingStatus.PENDING
                    || bookingStatus == BookingStatus.CONFIRMED
                    || bookingStatus == BookingStatus.RESCHEDULED) {
                return booking.getEndTime() == null || booking.getEndTime().isAfter(now);
            }
            return false;
        });
        if (hasActiveOrUpcoming) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "Cannot delete charger while active or upcoming bookings exist. Set status to Offline instead."
            );
        }

        chargerRepository.delete(charger);
        evictChargerCacheAfterCommit(chargerId);
        log.info("Charger deleted successfully: id={}, host={}", chargerId, hostEmail);
    }

    /**
     * Get all chargers owned by the host (batch-loaded without N+1 queries).
     */
    @Transactional(readOnly = true)
    public List<ChargerResponseDTO> getHostChargers(String hostEmail) {
        List<Charger> chargers = chargerRepository.findByHostEmailWithHost(hostEmail);
        return mapBatchToDTOs(chargers, true);
    }

    /**
     * Get host dashboard summary metrics.
     */
    @Transactional(readOnly = true)
    public HostDashboardDTO getHostDashboard(String hostEmail) {
        User host = userRepository.findByEmail(hostEmail)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found: " + hostEmail));

        List<Charger> chargers = chargerRepository.findByHostEmailWithHost(hostEmail);
        long totalChargers = chargers.size();
        long activeChargers = chargers.stream()
                .filter(c -> c.getStatus() == ChargerStatus.AVAILABLE)
                .count();

        long totalBookings = bookingRepository.countByChargerHostId(host.getId());
        BigDecimal totalEarnings = host.getWalletBalance() != null ? host.getWalletBalance() : BigDecimal.ZERO;

        List<ChargerResponseDTO> dtoList = mapBatchToDTOs(chargers, true);

        return HostDashboardDTO.builder()
                .totalChargers(totalChargers)
                .activeChargers(activeChargers)
                .totalBookings(totalBookings)
                .totalEarnings(totalEarnings)
                .chargers(dtoList)
                .build();
    }

    /**
     * Schedule O(1) cache invalidation after DB transaction commits (or immediately if no tx active).
     */
    public void evictChargerCacheAfterCommit(String chargerId) {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    evictNearbyCache(chargerId);
                }
            });
        } else {
            evictNearbyCache(chargerId);
        }
    }

    /**
     * O(1) invalidation via Redis namespace version bump + single-key detail delete (no KEYS * scan).
     */
    public void evictNearbyCache() {
        evictNearbyCache(null);
    }

    public void evictNearbyCache(String chargerId) {
        try {
            Long nextVersion = stringRedisTemplate.opsForValue().increment(NEARBY_VERSION_KEY);
            if (chargerId != null && !chargerId.isBlank()) {
                stringRedisTemplate.delete(DETAIL_CACHE_PREFIX + chargerId);
            }
            log.debug("Bumped nearby charger cache version to {} (chargerId={})", nextVersion, chargerId);
        } catch (Exception ex) {
            log.warn("Failed to invalidate Redis charger cache: {}", ex.getMessage());
        }
    }

    /**
     * Haversine formula calculation in kilometers.
     */
    public double calculateDistanceKm(double lat1, double lon1, double lat2, double lon2) {
        final int R = 6371; // Earth's radius in KM
        double latDistance = Math.toRadians(lat2 - lat1);
        double lonDistance = Math.toRadians(lon2 - lon1);
        double a = Math.sin(latDistance / 2) * Math.sin(latDistance / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(lonDistance / 2) * Math.sin(lonDistance / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return Math.round(R * c * 100.0) / 100.0;
    }

    private String getNearbyCacheVersion() {
        try {
            String ver = stringRedisTemplate.opsForValue().get(NEARBY_VERSION_KEY);
            return (ver != null && !ver.isBlank()) ? ver : "1";
        } catch (Exception ex) {
            return "1";
        }
    }

    private String buildCacheKey(
            double lat,
            double lng,
            double radiusKm,
            ConnectorType connectorType,
            Double minPowerKw,
            Double maxPrice
    ) {
        String ver = getNearbyCacheVersion();
        return String.format(
                "%sv%s:%.3f:%.3f:%.1f:%s:%s:%s",
                NEARBY_CACHE_PREFIX,
                ver,
                lat,
                lng,
                radiusKm,
                connectorType != null ? connectorType.name() : "ALL",
                minPowerKw != null ? minPowerKw.toString() : "ALL",
                maxPrice != null ? maxPrice.toString() : "ALL"
        );
    }

    private void validateGovernmentPermittedRate(
            ConnectorType connectorType,
            PricingModel pricingModel,
            BigDecimal pricePerKwh,
            BigDecimal pricePerHour
    ) {
        boolean isDc = connectorType == ConnectorType.CCS_2 || connectorType == ConnectorType.CHADEMO;
        PricingModel effectiveModel = pricingModel != null ? pricingModel : PricingModel.PER_KWH;

        if (effectiveModel == PricingModel.PER_HOUR) {
            BigDecimal min = isDc ? BigDecimal.valueOf(50.00) : BigDecimal.valueOf(25.00);
            BigDecimal max = isDc ? BigDecimal.valueOf(300.00) : BigDecimal.valueOf(150.00);
            if (pricePerHour == null || pricePerHour.compareTo(min) < 0 || pricePerHour.compareTo(max) > 0) {
                throw new ApiException(
                        HttpStatus.BAD_REQUEST,
                        "Base rate must be within the government-permitted range (₹" + min.stripTrailingZeros().toPlainString()
                                + " – ₹" + max.stripTrailingZeros().toPlainString() + " / hour)."
                );
            }
            return;
        }

        BigDecimal min = new BigDecimal("6.50");
        BigDecimal max = isDc ? new BigDecimal("24.00") : new BigDecimal("16.00");
        if (pricePerKwh == null || pricePerKwh.compareTo(min) < 0 || pricePerKwh.compareTo(max) > 0) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "Base rate must be within the government-permitted range (₹" + min.toPlainString()
                            + " – ₹" + max.toPlainString() + " / kWh)."
            );
        }
    }

    /**
     * Batch-loads host, availability slots, and quiet hours in at most 3 flat queries,
     * eliminating the 3N+1 lazy loading storm.
     */
    private List<ChargerResponseDTO> mapBatchToDTOs(List<Charger> chargers, boolean includePrivateHostFields) {
        if (chargers == null || chargers.isEmpty()) {
            return Collections.emptyList();
        }

        List<String> ids = chargers.stream().map(Charger::getId).toList();

        // Batch load hosts if not already initialized (e.g. from native SQL query)
        Map<String, User> hostByChargerId = new HashMap<>();
        boolean needsHostFetch = chargers.stream().anyMatch(c -> c.getHost() == null || !org.hibernate.Hibernate.isInitialized(c.getHost()));
        if (needsHostFetch) {
            for (Charger withHost : chargerRepository.findByIdInWithHost(ids)) {
                hostByChargerId.put(withHost.getId(), withHost.getHost());
            }
        } else {
            for (Charger c : chargers) {
                hostByChargerId.put(c.getId(), c.getHost());
            }
        }

        Map<String, List<AvailabilitySlotDTO>> slotsByCharger = availabilitySlotRepository.findByChargerIdIn(ids).stream()
                .collect(Collectors.groupingBy(
                        s -> s.getCharger().getId(),
                        Collectors.mapping(s -> AvailabilitySlotDTO.builder()
                                .dayOfWeek(s.getDayOfWeek())
                                .startTime(s.getStartTime())
                                .endTime(s.getEndTime())
                                .build(), Collectors.toList())
                ));

        Map<String, List<QuietHoursDTO>> quietByCharger = quietHoursRepository.findByChargerIdIn(ids).stream()
                .collect(Collectors.groupingBy(
                        q -> q.getCharger().getId(),
                        Collectors.mapping(q -> QuietHoursDTO.builder()
                                .dayOfWeek(q.getDayOfWeek())
                                .quietStart(q.getQuietStart())
                                .quietEnd(q.getQuietEnd())
                                .reason(q.getReason())
                                .build(), Collectors.toList())
                ));

        return chargers.stream().map(charger -> {
            User host = hostByChargerId.get(charger.getId());
            return ChargerResponseDTO.builder()
                    .id(charger.getId())
                    .hostId(host != null ? host.getId() : null)
                    .hostName(host != null ? host.getFullName() : null)
                    .hostEmail(includePrivateHostFields && host != null ? host.getEmail() : null)
                    .hostPhone(includePrivateHostFields && host != null ? host.getPhoneNumber() : null)
                    .title(charger.getTitle())
                    .address(charger.getAddress())
                    .latitude(charger.getLatitude())
                    .longitude(charger.getLongitude())
                    .connectorType(charger.getConnectorType())
                    .powerOutputKw(charger.getPowerOutputKw())
                    .pricePerHour(charger.getPricePerHour())
                    .pricePerKwh(charger.getPricePerKwh())
                    .pricingModel(charger.getPricingModel())
                    .status(charger.getStatus())
                    .accessInstructions(includePrivateHostFields ? charger.getAccessInstructions() : null)
                    .availabilitySlots(slotsByCharger.getOrDefault(charger.getId(), Collections.emptyList()))
                    .quietHours(quietByCharger.getOrDefault(charger.getId(), Collections.emptyList()))
                    .createdAt(charger.getCreatedAt())
                    .build();
        }).collect(Collectors.toList());
    }

    private ChargerResponseDTO mapToDTO(Charger charger) {
        List<AvailabilitySlotDTO> slotDTOs = charger.getAvailabilitySlots() != null
                ? charger.getAvailabilitySlots().stream()
                .map(s -> AvailabilitySlotDTO.builder()
                        .dayOfWeek(s.getDayOfWeek())
                        .startTime(s.getStartTime())
                        .endTime(s.getEndTime())
                        .build())
                .collect(Collectors.toList())
                : Collections.emptyList();

        List<QuietHoursDTO> quietDTOs = charger.getQuietHours() != null
                ? charger.getQuietHours().stream()
                .map(q -> QuietHoursDTO.builder()
                        .dayOfWeek(q.getDayOfWeek())
                        .quietStart(q.getQuietStart())
                        .quietEnd(q.getQuietEnd())
                        .reason(q.getReason())
                        .build())
                .collect(Collectors.toList())
                : Collections.emptyList();

        return ChargerResponseDTO.builder()
                .id(charger.getId())
                .hostId(charger.getHost() != null ? charger.getHost().getId() : null)
                .hostName(charger.getHost() != null ? charger.getHost().getFullName() : null)
                .hostEmail(charger.getHost() != null ? charger.getHost().getEmail() : null)
                .hostPhone(charger.getHost() != null ? charger.getHost().getPhoneNumber() : null)
                .title(charger.getTitle())
                .address(charger.getAddress())
                .latitude(charger.getLatitude())
                .longitude(charger.getLongitude())
                .connectorType(charger.getConnectorType())
                .powerOutputKw(charger.getPowerOutputKw())
                .pricePerHour(charger.getPricePerHour())
                .pricePerKwh(charger.getPricePerKwh())
                .pricingModel(charger.getPricingModel())
                .status(charger.getStatus())
                .accessInstructions(charger.getAccessInstructions())
                .availabilitySlots(slotDTOs)
                .quietHours(quietDTOs)
                .createdAt(charger.getCreatedAt())
                .build();
    }
}

