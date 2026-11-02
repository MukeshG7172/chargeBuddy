package com.chargeshare;

import com.chargeshare.user.dto.LoginRequest;
import com.chargeshare.user.service.AuthService;
import com.chargeshare.booking.dto.*;
import com.chargeshare.booking.entity.BookingStatus;
import com.chargeshare.booking.repository.BookingRepository;
import com.chargeshare.charger.dto.AvailabilitySlotDTO;
import com.chargeshare.charger.dto.ChargerCreateRequestDTO;
import com.chargeshare.charger.dto.ChargerResponseDTO;
import com.chargeshare.charger.dto.QuietHoursDTO;
import com.chargeshare.charger.entity.PricingModel;
import com.chargeshare.charger.service.ChargerService;
import com.chargeshare.security.UserPrincipal;
import com.chargeshare.user.entity.Role;
import com.chargeshare.vehicle.entity.ConnectorType;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
public class BookingIntegrationTest {

        @Autowired
        private MockMvc mockMvc;

        @Autowired
        private ObjectMapper objectMapper;

        @Autowired
        private AuthService authService;

        @Autowired
        private ChargerService chargerService;

        @Autowired
        private BookingRepository bookingRepository;

        private static String driverToken;
        private static String hostToken;
        private static String testChargerId;
        private static String createdBookingId;
        private static String checkinOtp;

        @BeforeEach
        void setUpTokens() {
                if (driverToken == null) {
                        var authRes = authService.login(LoginRequest.builder()
                                        .email("driver@chargebuddy.in")
                                        .password("482917")
                                        .build());
                        driverToken = authRes.getToken();
                }

                if (hostToken == null) {
                        var authRes = authService.login(LoginRequest.builder()
                                        .email("host@chargebuddy.in")
                                        .password("482917")
                                        .build());
                        hostToken = authRes.getToken();
                }
        }

    @Test
    @Order(1)
    void prepareTestChargerWithOperatingSlotsAndQuietHours() {
        // Register a test charger by Host with 22:00 - 06:00 quiet hours
        ChargerCreateRequestDTO request = ChargerCreateRequestDTO.builder()
                .title("Anna Nagar Concurrency Test Charger")
                .address("15 Test Road, Anna Nagar, Chennai")
                .latitude(13.0855)
                .longitude(80.2110)
                .connectorType(ConnectorType.TYPE_2)
                .powerOutputKw(11.0)
                .pricingModel(PricingModel.PER_KWH)
                .pricePerKwh(BigDecimal.valueOf(14.00))
                .slots(List.of(
                        AvailabilitySlotDTO.builder().dayOfWeek(1).startTime("06:00").endTime("22:00").build(),
                        AvailabilitySlotDTO.builder().dayOfWeek(2).startTime("06:00").endTime("22:00").build(),
                        AvailabilitySlotDTO.builder().dayOfWeek(3).startTime("06:00").endTime("22:00").build(),
                        AvailabilitySlotDTO.builder().dayOfWeek(4).startTime("06:00").endTime("22:00").build(),
                        AvailabilitySlotDTO.builder().dayOfWeek(5).startTime("06:00").endTime("22:00").build(),
                        AvailabilitySlotDTO.builder().dayOfWeek(6).startTime("06:00").endTime("22:00").build(),
                        AvailabilitySlotDTO.builder().dayOfWeek(7).startTime("06:00").endTime("22:00").build()
                ))
                .quietHours(List.of(
                        QuietHoursDTO.builder().dayOfWeek(1).quietStart("22:00").quietEnd("06:00").reason("Night residential quiet hours").build(),
                        QuietHoursDTO.builder().dayOfWeek(2).quietStart("22:00").quietEnd("06:00").reason("Night residential quiet hours").build(),
                        QuietHoursDTO.builder().dayOfWeek(3).quietStart("22:00").quietEnd("06:00").reason("Night residential quiet hours").build(),
                        QuietHoursDTO.builder().dayOfWeek(4).quietStart("22:00").quietEnd("06:00").reason("Night residential quiet hours").build(),
                        QuietHoursDTO.builder().dayOfWeek(5).quietStart("22:00").quietEnd("06:00").reason("Night residential quiet hours").build(),
                        QuietHoursDTO.builder().dayOfWeek(6).quietStart("22:00").quietEnd("06:00").reason("Night residential quiet hours").build(),
                        QuietHoursDTO.builder().dayOfWeek(7).quietStart("22:00").quietEnd("06:00").reason("Night residential quiet hours").build()
                ))
                .build();

        ChargerResponseDTO charger = chargerService.registerCharger(request, "host@chargebuddy.in");
        assertNotNull(charger.getId());
        testChargerId = charger.getId();
    }

        @Test
        @Order(2)
        void testCreateBookingSuccess() throws Exception {
                // Book tomorrow at 10:00 to 12:00
                LocalDateTime tomorrow = LocalDateTime.now().plusDays(1).withHour(10).withMinute(0).withSecond(0)
                                .withNano(0);
                LocalDateTime tomorrowEnd = tomorrow.plusHours(2);

                BookingCreateRequestDTO request = BookingCreateRequestDTO.builder()
                                .chargerId(testChargerId)
                                .startTime(tomorrow)
                                .endTime(tomorrowEnd)
                                .build();

                MvcResult result = mockMvc.perform(post("/api/v1/bookings")
                                .header("Authorization", "Bearer " + driverToken)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(request)))
                                .andExpect(status().isCreated())
                                .andExpect(jsonPath("$.success").value(true))
                                .andExpect(jsonPath("$.data.status").value("CONFIRMED"))
                                .andExpect(jsonPath("$.data.checkinOtp").isNotEmpty())
                                .andExpect(jsonPath("$.data.estimatedCost").isNotEmpty())
                                .andReturn();

                JsonNode root = objectMapper.readTree(result.getResponse().getContentAsString());
                createdBookingId = root.path("data").path("id").asText();
                checkinOtp = root.path("data").path("checkinOtp").asText();

                assertNotNull(createdBookingId);
                assertEquals(6, checkinOtp.length());
                assertTrue(checkinOtp.matches("^[0-9]{6}$"));
        }

        @Test
        @Order(3)
        void testPessimisticWriteLockConflictRejection() throws Exception {
                // Attempt an overlapping booking on the exact same charger: 11:00 to 13:00
                // (overlaps with 10:00 - 12:00)
                LocalDateTime tomorrow = LocalDateTime.now().plusDays(1).withHour(11).withMinute(0).withSecond(0)
                                .withNano(0);
                LocalDateTime tomorrowEnd = tomorrow.plusHours(2);

                BookingCreateRequestDTO request = BookingCreateRequestDTO.builder()
                                .chargerId(testChargerId)
                                .startTime(tomorrow)
                                .endTime(tomorrowEnd)
                                .build();

                mockMvc.perform(post("/api/v1/bookings")
                                .header("Authorization", "Bearer " + driverToken)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(request)))
                                .andExpect(status().isConflict())
                                .andExpect(jsonPath("$.success").value(false))
                                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers
                                                .containsString("overlaps with an existing reservation")));
        }

        @Test
        @Order(4)
        void testQuietHoursViolationRejection() throws Exception {
                // Attempt to book tomorrow during quiet hours at 23:00 to 01:00
                LocalDateTime tomorrowNight = LocalDateTime.now().plusDays(1).withHour(23).withMinute(0).withSecond(0)
                                .withNano(0);
                LocalDateTime nextMorning = tomorrowNight.plusHours(2);

                BookingCreateRequestDTO request = BookingCreateRequestDTO.builder()
                                .chargerId(testChargerId)
                                .startTime(tomorrowNight)
                                .endTime(nextMorning)
                                .build();

                mockMvc.perform(post("/api/v1/bookings")
                                .header("Authorization", "Bearer " + driverToken)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(request)))
                                .andExpect(status().isBadRequest())
                                .andExpect(jsonPath("$.success").value(false));
        }

        @Test
        @Order(5)
        void testHostVerifyCheckinOtp() throws Exception {
                assertNotNull(checkinOtp);

                VerifyOtpRequestDTO request = VerifyOtpRequestDTO.builder()
                                .checkinOtp(checkinOtp)
                                .chargerId(testChargerId)
                                .build();

                mockMvc.perform(post("/api/v1/bookings/verify-otp")
                                .header("Authorization", "Bearer " + hostToken)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(request)))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.success").value(true))
                                .andExpect(jsonPath("$.data.success").value(true))
                                .andExpect(jsonPath("$.data.bookingId").value(createdBookingId));

                // Verify status in DB is now IN_PROGRESS and isCheckedIn is true
                var updated = bookingRepository.findById(createdBookingId).orElseThrow();
                assertEquals(BookingStatus.IN_PROGRESS, updated.getStatus());
                assertTrue(updated.getIsCheckedIn());
        }

        @Test
        @Order(6)
        void testGetMyBookings() throws Exception {
                mockMvc.perform(get("/api/v1/bookings/my-bookings")
                                .header("Authorization", "Bearer " + driverToken))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.success").value(true))
                                .andExpect(jsonPath("$.data").isArray())
                                .andExpect(jsonPath("$.data[?(@.id == '" + createdBookingId + "')]").exists());
        }

        @Test
        @Order(7)
        void testCancelBooking() throws Exception {
                mockMvc.perform(post("/api/v1/bookings/" + createdBookingId + "/cancel")
                                .header("Authorization", "Bearer " + driverToken)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"reason\": \"Driver schedule changed\"}"))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.success").value(true))
                                .andExpect(jsonPath("$.data.status").value("CANCELLED"));

                var updated = bookingRepository.findById(createdBookingId).orElseThrow();
                assertEquals(BookingStatus.CANCELLED, updated.getStatus());
        }
}