package com.chargeshare.trip.repository;

import com.chargeshare.trip.entity.FleetVehicle;
import com.chargeshare.trip.entity.FleetVehicleStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface FleetVehicleRepository extends JpaRepository<FleetVehicle, String> {
    Optional<FleetVehicle> findByRegNumber(String regNumber);
    List<FleetVehicle> findByStatus(FleetVehicleStatus status);
    List<FleetVehicle> findByPartnerName(String partnerName);
}

