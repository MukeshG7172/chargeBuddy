package com.chargeshare.charger.repository;

import com.chargeshare.charger.entity.AvailabilitySlot;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AvailabilitySlotRepository extends JpaRepository<AvailabilitySlot, String> {
    List<AvailabilitySlot> findByChargerId(String chargerId);
    List<AvailabilitySlot> findByChargerIdAndDayOfWeek(String chargerId, Integer dayOfWeek);
}

