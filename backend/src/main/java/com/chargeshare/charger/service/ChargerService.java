package com.chargeshare.charger.service;

import com.chargeshare.booking.repository.BookingRepository;
import com.chargeshare.charger.dto.*;
import com.chargeshare.charger.entity.AvailabilitySlot;
import com.chargeshare.charger.entity.Charger;
import com.chargeshare.charger.entity.ChargerStatus;
import com.chargeshare.charger.entity.QuietHours;
import com.chargeshare.charger.repository.ChargerRepository;
import com.chargeshare.exception.ApiException;
import com.chargeshare.user.entity.Role;
import com.chargeshare.user.entity.User;
import com.chargeshare.user.repository.UserRepository;
import com.chargeshare.vehicle.entity.ConnectorType;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Duration;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class ChargerService {

    private final ChargerRepository chargerRepository;
    private final UserRepository userRepository;
    private final BookingRepository bookingRepository;
    private final RedisTemplate<String, Object> redisTemplate;

    private static final String CACHE_PREFIX = "charger:nearby:";
    private static final Duration CACHE_TTL = Duration.ofMinutes(5);

    /**
     * Geo-spatial search for nearby chargers with Haversine distance and dynamic filters.
     * Results are cached in Redis with a 5-minute TTL.
     */
    @SuppressWarnings("unchecked")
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
            Object cached = redisTemplate.opsForValue().get(cacheKey);
            if (cached instanceof List<?>) {
                log.debug("Redis Cache HIT for key: {}", cacheKey);
                return (List<ChargerResponseDTO>) cached;
            }
        } catch (Exception ex) {
            log.warn("Redis read exception for key {}: {}", cacheKey, ex.getMessage());
        }

        // 2. Query Database with Haversine distance bounding
        String connectorStr = connectorType != null ? connectorType.name() : null;
        List<Charger> chargers = chargerRepository.findNearbyChargersWithFilters(
                lat, lng, radiusKm, connectorStr, minPowerKw, maxPrice
        );

        List<ChargerResponseDTO> results = chargers.stream()
                .map(charger -> {
                    ChargerResponseDTO dto = mapToDTO(charger);
                    dto.setDistanceKm(calculateDistanceKm(lat, lng, charger.getLatitude(), charger.getLongitude()));
                    return dto;
                })
                .sorted(Comparator.comparingDouble(dto -> dto.getDistanceKm() != null ? dto.getDistanceKm() : Double.MAX_VALUE))
                .collect(Collectors.toList());

        // 3. Store in Redis cache with 5-minute TTL
        try {
            redisTemplate.opsForValue().set(cacheKey, results, CACHE_TTL);
            log.debug("Stored {} nearby chargers in Redis cache for key: {}", results.size(), cacheKey);
        } catch (Exception ex) {
            log.warn("Redis write exception for key {}: {}", cacheKey, ex.getMessage());
        }

        return results;
    }

    /**
     * Get charger details by ID.
     */
    @Transactional(readOnly = true)
    public ChargerResponseDTO getChargerById(String id, Double userLat, Double userLng) {
        Charger charger = chargerRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Charger not found with ID: " + id));

        ChargerResponseDTO dto = mapToDTO(charger);
        if (userLat != null && userLng != null) {
            dto.setDistanceKm(calculateDistanceKm(userLat, userLng, charger.getLatitude(), charger.getLongitude()));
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
        evictNearbyCache();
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
        Charger charger = chargerRepository.findById(chargerId)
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
        evictNearbyCache();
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
        Charger charger = chargerRepository.findById(chargerId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Charger not found with ID: " + chargerId));

        if (!charger.getHost().getEmail().equalsIgnoreCase(hostEmail)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Only the host who created this charger can update it");
        }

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
        evictNearbyCache();
        log.info("Charger updated successfully: id={}, title={}, host={}", saved.getId(), saved.getTitle(), hostEmail);

        return mapToDTO(saved);
    }

    /**
     * Update the operational status of a charger (e.g. AVAILABLE vs OFFLINE / PAUSED).
     * Only the host who created the charger can update its status.
     */
    @Transactional
    public ChargerResponseDTO updateChargerStatus(String chargerId, ChargerStatus status, String hostEmail) {
        Charger charger = chargerRepository.findById(chargerId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Charger not found with ID: " + chargerId));

        if (!charger.getHost().getEmail().equalsIgnoreCase(hostEmail)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Only the host who created this charger can update its status");
        }

        charger.setStatus(status != null ? status : ChargerStatus.AVAILABLE);
        Charger saved = chargerRepository.save(charger);
        evictNearbyCache();
        log.info("Charger status updated: id={}, status={}, host={}", chargerId, charger.getStatus(), hostEmail);

        return mapToDTO(saved);
    }

    /**
     * Delete / remove a charger listing.
     */
    @Transactional
    public void deleteCharger(String chargerId, String hostEmail) {
        Charger charger = chargerRepository.findById(chargerId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Charger not found with ID: " + chargerId));

        if (!charger.getHost().getEmail().equalsIgnoreCase(hostEmail)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Only the host who created this charger can delete it");
        }

        chargerRepository.delete(charger);
        evictNearbyCache();
        log.info("Charger deleted successfully: id={}, host={}", chargerId, hostEmail);
    }

    /**
     * Get all chargers owned by the host.
     */
    @Transactional(readOnly = true)
    public List<ChargerResponseDTO> getHostChargers(String hostEmail) {
        return chargerRepository.findByHostEmail(hostEmail).stream()
                .map(this::mapToDTO)
                .collect(Collectors.toList());
    }

    /**
     * Get host dashboard summary metrics.
     */
    @Transactional(readOnly = true)
    public HostDashboardDTO getHostDashboard(String hostEmail) {
        User host = userRepository.findByEmail(hostEmail)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found: " + hostEmail));

        List<Charger> chargers = chargerRepository.findByHostEmail(hostEmail);
        long totalChargers = chargers.size();
        long activeChargers = chargers.stream()
                .filter(c -> c.getStatus() == ChargerStatus.AVAILABLE)
                .count();

        long totalBookings = bookingRepository.countByChargerHostId(host.getId());
        BigDecimal totalEarnings = host.getWalletBalance() != null ? host.getWalletBalance() : BigDecimal.ZERO;

        List<ChargerResponseDTO> dtoList = chargers.stream()
                .map(this::mapToDTO)
                .collect(Collectors.toList());

        return HostDashboardDTO.builder()
                .totalChargers(totalChargers)
                .activeChargers(activeChargers)
                .totalBookings(totalBookings)
                .totalEarnings(totalEarnings)
                .chargers(dtoList)
                .build();
    }

    /**
     * Invalidate all nearby charger geo caches.
     */
    public void evictNearbyCache() {
        try {
            Set<String> keys = redisTemplate.keys(CACHE_PREFIX + "*");
            if (keys != null && !keys.isEmpty()) {
                redisTemplate.delete(keys);
                log.info("Evicted {} cached geo queries matching '{}*'", keys.size(), CACHE_PREFIX);
            }
        } catch (Exception ex) {
            log.warn("Failed to evict Redis nearby cache: {}", ex.getMessage());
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

    private String buildCacheKey(
            double lat,
            double lng,
            double radiusKm,
            ConnectorType connectorType,
            Double minPowerKw,
            Double maxPrice
    ) {
        return String.format(
                "%s%.3f:%.3f:%.1f:%s:%s:%s",
                CACHE_PREFIX,
                lat,
                lng,
                radiusKm,
                connectorType != null ? connectorType.name() : "ALL",
                minPowerKw != null ? minPowerKw.toString() : "ALL",
                maxPrice != null ? maxPrice.toString() : "ALL"
        );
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

