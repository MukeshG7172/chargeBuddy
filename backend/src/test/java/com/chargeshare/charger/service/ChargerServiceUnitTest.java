package com.chargeshare.charger.service;

import com.chargeshare.booking.repository.BookingRepository;
import com.chargeshare.charger.dto.ChargerResponseDTO;
import com.chargeshare.charger.entity.AvailabilitySlot;
import com.chargeshare.charger.entity.Charger;
import com.chargeshare.charger.entity.ChargerStatus;
import com.chargeshare.charger.entity.PricingModel;
import com.chargeshare.charger.repository.AvailabilitySlotRepository;
import com.chargeshare.charger.repository.ChargerRepository;
import com.chargeshare.charger.repository.QuietHoursRepository;
import com.chargeshare.user.entity.User;
import com.chargeshare.user.repository.UserRepository;
import com.chargeshare.vehicle.entity.ConnectorType;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ValueOperations;

import java.math.BigDecimal;
import java.time.Duration;
import java.util.Collections;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ChargerServiceUnitTest {

    @Mock private ChargerRepository chargerRepository;
    @Mock private AvailabilitySlotRepository availabilitySlotRepository;
    @Mock private QuietHoursRepository quietHoursRepository;
    @Mock private UserRepository userRepository;
    @Mock private BookingRepository bookingRepository;
    @Mock private StringRedisTemplate stringRedisTemplate;
    @Mock private ValueOperations<String, String> valueOperations;

    private ChargerService chargerService;

    @BeforeEach
    void setUp() {
        ObjectMapper objectMapper = new ObjectMapper().registerModule(new JavaTimeModule());
        chargerService = new ChargerService(
                chargerRepository,
                availabilitySlotRepository,
                quietHoursRepository,
                userRepository,
                bookingRepository,
                stringRedisTemplate,
                objectMapper
        );
    }

    @Test
    @DisplayName("findNearbyChargers batch-loads associations and strips private host PII on public discovery")
    void testFindNearbyChargersBatchLoadsAndStripsPii() {
        when(stringRedisTemplate.opsForValue()).thenReturn(valueOperations);
        when(valueOperations.get("cb:v1:charger:nearby:ver")).thenReturn("3");
        when(valueOperations.get(startsWith("cb:v1:charger:nearby:v3:"))).thenReturn(null);

        User host = User.builder()
                .id("host-1")
                .fullName("Priya Host")
                .email("priya@chargebuddy.in")
                .phoneNumber("+919876543210")
                .build();

        Charger charger = Charger.builder()
                .id("chg-1")
                .host(host)
                .title("Anna Nagar Fast Hub")
                .address("Anna Nagar, Chennai")
                .latitude(13.0850)
                .longitude(80.2101)
                .connectorType(ConnectorType.CCS_2)
                .powerOutputKw(22.0)
                .pricePerKwh(BigDecimal.valueOf(15.00))
                .pricingModel(PricingModel.PER_KWH)
                .status(ChargerStatus.AVAILABLE)
                .accessInstructions("Secret gate code 9999")
                .build();

        when(chargerRepository.findNearbyChargersWithFilters(
                eq(13.085), eq(80.2101), eq(15.0),
                anyDouble(), anyDouble(), anyDouble(), anyDouble(),
                isNull(), isNull(), isNull()
        )).thenReturn(List.of(charger));

        when(availabilitySlotRepository.findByChargerIdIn(List.of("chg-1"))).thenReturn(List.of(
                AvailabilitySlot.builder().charger(charger).dayOfWeek(1).startTime("08:00").endTime("20:00").build()
        ));
        when(quietHoursRepository.findByChargerIdIn(List.of("chg-1"))).thenReturn(Collections.emptyList());

        List<ChargerResponseDTO> results = chargerService.findNearbyChargers(13.085, 80.2101, 15.0, null, null, null);

        assertEquals(1, results.size());
        ChargerResponseDTO dto = results.get(0);
        assertEquals("Anna Nagar Fast Hub", dto.getTitle());
        assertEquals("Priya Host", dto.getHostName());
        assertNull(dto.getHostEmail(), "Public discovery must not expose hostEmail");
        assertNull(dto.getHostPhone(), "Public discovery must not expose hostPhone");
        assertNull(dto.getAccessInstructions(), "Public discovery must not expose accessInstructions");
        assertEquals(1, dto.getAvailabilitySlots().size());

        verify(valueOperations).set(startsWith("cb:v1:charger:nearby:v3:"), anyString(), any(Duration.class));
    }

    @Test
    @DisplayName("evictNearbyCache bumps O(1) version key and deletes detail key without calling KEYS *")
    void testEvictNearbyCacheUsesO1VersionBump() {
        when(stringRedisTemplate.opsForValue()).thenReturn(valueOperations);
        when(valueOperations.increment("cb:v1:charger:nearby:ver")).thenReturn(4L);

        chargerService.evictNearbyCache("chg-42");

        verify(valueOperations).increment("cb:v1:charger:nearby:ver");
        verify(stringRedisTemplate).delete("cb:v1:charger:detail:chg-42");
        verify(stringRedisTemplate, never()).keys(anyString());
    }
}
