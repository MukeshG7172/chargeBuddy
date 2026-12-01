package com.chargeshare.admin.repository;

import com.chargeshare.admin.entity.HostVerification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface HostVerificationRepository extends JpaRepository<HostVerification, String> {
    Optional<HostVerification> findByUserId(String userId);
    List<HostVerification> findAllByOrderBySubmittedAtDesc();
}
