package com.billbuddy.backend.dto;

import com.billbuddy.backend.model.ExpenseGroup;
import com.billbuddy.backend.model.User;

import java.time.Instant;
import java.util.Comparator;
import java.util.List;

public record GroupResponse(Long id, String name, Long createdBy, List<UserResponse> members, Instant createdAt) {

    public static GroupResponse from(ExpenseGroup group) {
        List<UserResponse> members = group.getMembers().stream()
                .sorted(Comparator.comparing(User::getName, String.CASE_INSENSITIVE_ORDER))
                .map(UserResponse::from)
                .toList();
        return new GroupResponse(
                group.getId(),
                group.getName(),
                group.getCreatedBy().getId(),
                members,
                group.getCreatedAt());
    }
}
