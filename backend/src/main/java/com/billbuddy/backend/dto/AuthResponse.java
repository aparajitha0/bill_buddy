package com.billbuddy.backend.dto;

public record AuthResponse(String token, UserResponse user) {
}
