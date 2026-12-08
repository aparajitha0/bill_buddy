package com.billbuddy.backend.repository;

import com.billbuddy.backend.model.ExpenseGroup;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ExpenseGroupRepository extends JpaRepository<ExpenseGroup, Long> {
    // All groups a given user belongs to
    List<ExpenseGroup> findByMembersId(Long userId);
}
