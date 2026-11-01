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
    List<Charger> findByStatus(ChargerStatus status);
    List<Charger> findByConnectorTypeAndStatus(ConnectorType connectorType, ChargerStatus status);

    // Haversine geo-distance bounding query in SQL (radius in kilometers)
    @Query(value = "SELECT c.* FROM chargers c " +
                   "WHERE (6371 * acos(cos(radians(:lat)) * cos(radians(c.latitude)) * " +
                   "cos(radians(c.longitude) - radians(:lng)) + sin(radians(:lat)) * sin(radians(c.latitude)))) <= :radiusKm " +
                   "AND c.status = 'AVAILABLE'", nativeQuery = true)
    List<Charger> findNearbyChargers(@Param("lat") double lat,
                                     @Param("lng") double lng,
                                     @Param("radiusKm") double radiusKm);
}

