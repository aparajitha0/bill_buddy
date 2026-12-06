package com.chukta.backend.dto;

public record AuthResponse(String token, UserResponse user) {
}
