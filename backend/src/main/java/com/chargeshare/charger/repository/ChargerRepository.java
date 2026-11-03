package com.chargeshare.charger.repository;

import com.chargeshare.charger.entity.Charger;
import com.chargeshare.charger.entity.ChargerStatus;
import com.chargeshare.vehicle.entity.ConnectorType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ChargerRepository extends JpaRepository<Charger, String> {
    List<Charger> findByHostId(String hostId);
    List<Charger> findByHostEmail(String hostEmail);
    long countByHostEmail(String hostEmail);
    long countByHostEmailAndStatus(String hostEmail, ChargerStatus status);
    List<Charger> findByStatus(ChargerStatus status);
    List<Charger> findByConnectorTypeAndStatus(ConnectorType connectorType, ChargerStatus status);

    // Haversine geo-distance bounding query in SQL (radius in kilometers) with dynamic filters
    @Query(value = "SELECT c.* FROM chargers c " +
                   "WHERE (6371 * acos(least(1.0, greatest(-1.0, " +
                   "cos(radians(:lat)) * cos(radians(c.latitude)) * cos(radians(c.longitude) - radians(:lng)) + " +
                   "sin(radians(:lat)) * sin(radians(c.latitude)))))) <= :radiusKm " +
                   "AND (:connectorType IS NULL OR c.\"connectorType\"::text = :connectorType) " +
                   "AND (:minPowerKw IS NULL OR c.\"powerOutputKw\" >= :minPowerKw) " +
                   "AND (:maxPrice IS NULL OR COALESCE(c.\"pricePerKwh\", c.\"pricePerHour\", 0) <= :maxPrice) " +
                   "AND c.status = 'AVAILABLE' " +
                   "ORDER BY (6371 * acos(least(1.0, greatest(-1.0, " +
                   "cos(radians(:lat)) * cos(radians(c.latitude)) * cos(radians(c.longitude) - radians(:lng)) + " +
                   "sin(radians(:lat)) * sin(radians(c.latitude)))))) ASC", nativeQuery = true)
    List<Charger> findNearbyChargersWithFilters(
            @Param("lat") double lat,
            @Param("lng") double lng,
            @Param("radiusKm") double radiusKm,
            @Param("connectorType") String connectorType,
            @Param("minPowerKw") Double minPowerKw,
            @Param("maxPrice") Double maxPrice
    );

    @Query(value = "SELECT c.* FROM chargers c " +
                   "WHERE (6371 * acos(least(1.0, greatest(-1.0, " +
                   "cos(radians(:lat)) * cos(radians(c.latitude)) * cos(radians(c.longitude) - radians(:lng)) + " +
                   "sin(radians(:lat)) * sin(radians(c.latitude)))))) <= :radiusKm " +
                   "AND c.status = 'AVAILABLE'", nativeQuery = true)
    List<Charger> findNearbyChargers(@Param("lat") double lat,
                                     @Param("lng") double lng,
                                     @Param("radiusKm") double radiusKm);
}
