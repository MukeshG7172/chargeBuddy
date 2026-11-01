package com.chargeshare.impact.repository;

import com.chargeshare.impact.entity.GreenImpactMetric;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface GreenImpactRepository extends JpaRepository<GreenImpactMetric, String> {
    Optional<GreenImpactMetric> findByUserId(String userId);
}

