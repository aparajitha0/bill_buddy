package com.billbuddy.backend.dto;

import com.billbuddy.backend.model.SplitType;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.util.List;

public record CreateExpenseRequest(
        @NotBlank String description,
        @NotNull @DecimalMin("0.01") BigDecimal amount,
        @NotNull Long paidByUserId,
        @NotNull SplitType splitType,
        @NotEmpty List<SplitInput> splits
) {}
