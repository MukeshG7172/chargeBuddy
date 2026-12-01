package com.chargeshare.charger.repository;

import com.chargeshare.charger.entity.QuietHours;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface QuietHoursRepository extends JpaRepository<QuietHours, String> {
    List<QuietHours> findByChargerId(String chargerId);
    List<QuietHours> findByChargerIdAndDayOfWeek(String chargerId, Integer dayOfWeek);

    @Query("SELECT q FROM QuietHours q WHERE q.charger.id IN :chargerIds")
    List<QuietHours> findByChargerIdIn(@Param("chargerIds") List<String> chargerIds);
}

