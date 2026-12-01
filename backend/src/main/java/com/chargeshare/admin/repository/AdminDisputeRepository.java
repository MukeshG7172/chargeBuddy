package com.chargeshare.admin.repository;

import com.chargeshare.admin.entity.AdminDispute;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AdminDisputeRepository extends JpaRepository<AdminDispute, String> {
    List<AdminDispute> findAllByOrderByOpenedAtDesc();
    long countByStatusIn(List<String> statuses);
}
