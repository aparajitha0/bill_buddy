package com.billbuddy.backend.dto;

import com.billbuddy.backend.model.User;

// What we send back about a user. Never includes the password hash.
public record UserResponse(Long id, String name, String email) {
    public static UserResponse from(User user) {
        return new UserResponse(user.getId(), user.getName(), user.getEmail());
    }
}
