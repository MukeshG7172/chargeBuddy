package com.chargeshare;

import com.chargeshare.charger.entity.Charger;
import com.chargeshare.charger.repository.ChargerRepository;
import com.chargeshare.trip.entity.FleetVehicle;
import com.chargeshare.trip.repository.FleetVehicleRepository;
import com.chargeshare.user.entity.User;
import com.chargeshare.user.repository.UserRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
class SupabaseDataIntegrationTest {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ChargerRepository chargerRepository;

    @Autowired
    private FleetVehicleRepository fleetVehicleRepository;

    @Test
    @DisplayName("Verify Spring Data JPA connects to Supabase and queries seeded Users")
    void testFindUsersFromSupabase() {
        List<User> users = userRepository.findAll();
        assertNotNull(users, "Users list should not be null");
        assertFalse(users.isEmpty(), "Users table should have seeded rows");
        assertTrue(users.stream().anyMatch(u -> "driver@chargebuddy.in".equals(u.getEmail())), 
                   "Driver user should be present in Supabase");
        assertTrue(users.stream().anyMatch(u -> "host@chargebuddy.in".equals(u.getEmail())), 
                   "Host user should be present in Supabase");
    }

    @Test
    @DisplayName("Verify Spring Data JPA queries seeded Chargers matching Leaflet coordinates")
    void testFindChargersFromSupabase() {
        List<Charger> chargers = chargerRepository.findAll();
        assertNotNull(chargers, "Chargers list should not be null");
        assertTrue(chargers.size() >= 4, "Should find at least 4 chargers in Supabase");
        assertTrue(chargers.stream().anyMatch(c -> c.getTitle().contains("Anna Nagar")), 
                   "Anna Nagar charger should be found in Supabase");
    }

    @Test
    @DisplayName("Verify Spring Data JPA queries seeded UPS Delivery Fleet Vehicles")
    void testFindFleetVehiclesFromSupabase() {
        List<FleetVehicle> vehicles = fleetVehicleRepository.findAll();
        assertNotNull(vehicles, "Fleet vehicles list should not be null");
        assertTrue(vehicles.size() >= 4, "Should find at least 4 fleet vehicles in Supabase");
    }
}

