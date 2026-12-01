package com.chargeshare.admin.repository;

import com.chargeshare.admin.entity.UserModerationState;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface UserModerationRepository extends JpaRepository<UserModerationState, String> {
}
