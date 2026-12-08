package com.billbuddy.backend.dto;

import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

public record SplitInput(
        @NotNull Long userId,
        BigDecimal value
) {}
