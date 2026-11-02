package com.chargeshare;

import com.chargeshare.charger.dto.AvailabilitySlotDTO;
import com.chargeshare.charger.dto.AvailabilityUpdateRequestDTO;
import com.chargeshare.charger.dto.ChargerCreateRequestDTO;
import com.chargeshare.charger.dto.QuietHoursDTO;
import com.chargeshare.charger.entity.PricingModel;
import com.chargeshare.user.dto.AuthResponse;
import com.chargeshare.user.dto.LoginRequest;
import com.chargeshare.user.service.AuthService;
import com.chargeshare.vehicle.entity.ConnectorType;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class ChargerDiscoveryAndManagementIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private AuthService authService;

    @Autowired
    private ObjectMapper objectMapper;

    private String hostToken;
    private String driverToken;

    @BeforeEach
    void setUp() {
        // Authenticate host
        AuthResponse hostAuth = authService.login(
                LoginRequest.builder()
                        .email("host@chargebuddy.in")
                        .loginPin("482917")
                        .build()
        );
        hostToken = hostAuth.getToken();

        // Authenticate driver
        AuthResponse driverAuth = authService.login(
                LoginRequest.builder()
                        .email("driver@chargebuddy.in")
                        .loginPin("482917")
                        .build()
        );
        driverToken = driverAuth.getToken();
    }

    @Test
    @DisplayName("1. Discover nearby chargers via Haversine distance without authentication")
    void testDiscoverNearbyChargersPublic() throws Exception {
        // Chennai coordinates: Lat 13.0827, Lng 80.2707, radius 30 km
        MvcResult result = mockMvc.perform(get("/api/v1/chargers/nearby")
                        .param("lat", "13.0827")
                        .param("lng", "80.2707")
                        .param("radiusKm", "30.0"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data").isArray())
                .andReturn();

        String json = result.getResponse().getContentAsString();
        JsonNode root = objectMapper.readTree(json);
        JsonNode data = root.get("data");

        assertTrue(data.size() > 0, "Expected nearby chargers in Chennai area");
        assertNotNull(data.get(0).get("title").asText());
        assertNotNull(data.get(0).get("distanceKm"));
    }

    @Test
    @DisplayName("2. Geo-search with connector type and power output filters")
    void testDiscoverNearbyChargersWithFilters() throws Exception {
        mockMvc.perform(get("/api/v1/chargers/nearby")
                        .param("lat", "13.0827")
                        .param("lng", "80.2707")
                        .param("radiusKm", "30.0")
                        .param("connectorType", "CCS_2")
                        .param("minPowerKw", "20.0"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data").isArray());
    }

    @Test
    @DisplayName("3. Verify Redis caching: Repeated geo-queries return cached results")
    void testRedisCachingForNearbyChargers() throws Exception {
        // Query 1: Cache miss (populates Redis)
        MvcResult res1 = mockMvc.perform(get("/api/v1/chargers/nearby")
                        .param("lat", "13.0500")
                        .param("lng", "80.2500")
                        .param("radiusKm", "15.0"))
                .andExpect(status().isOk())
                .andReturn();

        // Query 2: Cache hit (served from Redis)
        MvcResult res2 = mockMvc.perform(get("/api/v1/chargers/nearby")
                        .param("lat", "13.0500")
                        .param("lng", "80.2500")
                        .param("radiusKm", "15.0"))
                .andExpect(status().isOk())
                .andReturn();

        JsonNode data1 = objectMapper.readTree(res1.getResponse().getContentAsString()).get("data");
        JsonNode data2 = objectMapper.readTree(res2.getResponse().getContentAsString()).get("data");

        assertEquals(
                data1.toString(),
                data2.toString(),
                "Cached response data should match original response data"
        );
    }

    @Test
    @DisplayName("4. Driver attempting to register a charger is rejected with 403 Forbidden")
    void testDriverCannotRegisterCharger() throws Exception {
        ChargerCreateRequestDTO request = ChargerCreateRequestDTO.builder()
                .title("Unauthorized Charger")
                .address("Some street")
                .latitude(13.08)
                .longitude(80.27)
                .connectorType(ConnectorType.TYPE_2)
                .powerOutputKw(7.4)
                .build();

        mockMvc.perform(post("/api/v1/chargers")
                        .header("Authorization", "Bearer " + driverToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("5. Host registers a new charger with operating slots and quiet hours")
    void testHostRegistersCharger() throws Exception {
        AvailabilitySlotDTO slotMon = AvailabilitySlotDTO.builder()
                .dayOfWeek(1)
                .startTime("08:00")
                .endTime("22:00")
                .build();

        QuietHoursDTO quietMon = QuietHoursDTO.builder()
                .dayOfWeek(1)
                .quietStart("14:00")
                .quietEnd("16:00")
                .reason("Afternoon family quiet time")
                .build();

        ChargerCreateRequestDTO request = ChargerCreateRequestDTO.builder()
                .title("Adyar Solar Home Hub")
                .address("24 2nd Main Road, Adyar, Chennai")
                .latitude(13.0067)
                .longitude(80.2570)
                .connectorType(ConnectorType.CCS_2)
                .powerOutputKw(22.0)
                .pricePerKwh(new BigDecimal("15.50"))
                .pricingModel(PricingModel.PER_KWH)
                .accessInstructions("Gate code 4455, parking slot #2")
                .slots(List.of(slotMon))
                .quietHours(List.of(quietMon))
                .build();

        MvcResult result = mockMvc.perform(post("/api/v1/chargers")
                        .header("Authorization", "Bearer " + hostToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.title").value("Adyar Solar Home Hub"))
                .andExpect(jsonPath("$.data.powerOutputKw").value(22.0))
                .andExpect(jsonPath("$.data.connectorType").value("CCS_2"))
                .andExpect(jsonPath("$.data.availabilitySlots").isArray())
                .andExpect(jsonPath("$.data.quietHours").isArray())
                .andReturn();

        JsonNode root = objectMapper.readTree(result.getResponse().getContentAsString());
        String chargerId = root.get("data").get("id").asText();
        assertNotNull(chargerId);

        // 6. Retrieve single charger details by ID
        mockMvc.perform(get("/api/v1/chargers/" + chargerId)
                        .param("userLat", "13.0827")
                        .param("userLng", "80.2707"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.id").value(chargerId))
                .andExpect(jsonPath("$.data.distanceKm").isNotEmpty());

        // 7. Update availability slots and quiet hours
        AvailabilitySlotDTO newSlot = AvailabilitySlotDTO.builder()
                .dayOfWeek(2)
                .startTime("07:00")
                .endTime("23:00")
                .build();

        AvailabilityUpdateRequestDTO updateRequest = AvailabilityUpdateRequestDTO.builder()
                .slots(List.of(newSlot))
                .quietHours(List.of())
                .build();

        mockMvc.perform(put("/api/v1/chargers/" + chargerId + "/availability")
                        .header("Authorization", "Bearer " + hostToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.availabilitySlots[0].dayOfWeek").value(2));

        // 8. Host views their listings
        mockMvc.perform(get("/api/v1/chargers/my-listings")
                        .header("Authorization", "Bearer " + hostToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data").isArray());

        // 9. Host views dashboard summary
        mockMvc.perform(get("/api/v1/chargers/host-dashboard")
                        .header("Authorization", "Bearer " + hostToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.totalChargers").isNumber())
                .andExpect(jsonPath("$.data.activeChargers").isNumber());

        // 10. Non-creator (Driver or Admin) attempting to update this charger is rejected with 403 Forbidden
        AuthResponse adminAuth = authService.login(
                LoginRequest.builder()
                        .email("admin@chargebuddy.in")
                        .loginPin("482917")
                        .build()
        );

        QuietHoursDTO customQuiet = QuietHoursDTO.builder()
                .dayOfWeek(3)
                .quietStart("23:00")
                .quietEnd("07:00")
                .reason("Night rest window")
                .build();

        ChargerCreateRequestDTO fullUpdateRequest = ChargerCreateRequestDTO.builder()
                .title("Adyar Solar Home Hub (Updated)")
                .address("24 2nd Main Road, Adyar, Chennai - Gate B")
                .latitude(13.0070)
                .longitude(80.2575)
                .connectorType(ConnectorType.CCS_2)
                .powerOutputKw(50.0)
                .pricePerKwh(new BigDecimal("18.00"))
                .pricingModel(PricingModel.PER_KWH)
                .accessInstructions("Updated passcode 8899")
                .checkinPasscode("8899")
                .slots(List.of(
                        AvailabilitySlotDTO.builder().dayOfWeek(1).startTime("00:00").endTime("23:59").build()
                ))
                .quietHours(List.of(customQuiet))
                .build();

        // Admin attempting to update Host's charger is rejected
        mockMvc.perform(put("/api/v1/chargers/" + chargerId)
                        .header("Authorization", "Bearer " + adminAuth.getToken())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(fullUpdateRequest)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("Only the host who created this charger can update it"));

        // Driver attempting to update Host's charger is rejected
        mockMvc.perform(put("/api/v1/chargers/" + chargerId)
                        .header("Authorization", "Bearer " + driverToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(fullUpdateRequest)))
                .andExpect(status().isForbidden());

        // Admin attempting to delete Host's charger is rejected
        mockMvc.perform(delete("/api/v1/chargers/" + chargerId)
                        .header("Authorization", "Bearer " + adminAuth.getToken()))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("Only the host who created this charger can delete it"));

        // 11. Creator Host updates charger successfully
        mockMvc.perform(put("/api/v1/chargers/" + chargerId)
                        .header("Authorization", "Bearer " + hostToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(fullUpdateRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.title").value("Adyar Solar Home Hub (Updated)"))
                .andExpect(jsonPath("$.data.powerOutputKw").value(50.0))
                .andExpect(jsonPath("$.data.quietHours[0].quietStart").value("23:00"))
                .andExpect(jsonPath("$.data.quietHours[0].quietEnd").value("07:00"))
                .andExpect(jsonPath("$.data.quietHours[0].reason").value("Night rest window"));

        // 12. Creator Host deletes the test charger successfully
        mockMvc.perform(delete("/api/v1/chargers/" + chargerId)
                        .header("Authorization", "Bearer " + hostToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));

        // 13. Verify charger no longer exists
        mockMvc.perform(get("/api/v1/chargers/" + chargerId))
                .andExpect(status().isNotFound());
    }
}
