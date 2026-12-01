package com.chargeshare.charger.repository;

import com.chargeshare.charger.entity.AvailabilitySlot;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AvailabilitySlotRepository extends JpaRepository<AvailabilitySlot, String> {
    List<AvailabilitySlot> findByChargerId(String chargerId);
    List<AvailabilitySlot> findByChargerIdAndDayOfWeek(String chargerId, Integer dayOfWeek);

    @Query("SELECT s FROM AvailabilitySlot s WHERE s.charger.id IN :chargerIds")
    List<AvailabilitySlot> findByChargerIdIn(@Param("chargerIds") List<String> chargerIds);
}

