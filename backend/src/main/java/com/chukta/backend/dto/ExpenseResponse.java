package com.chukta.backend.dto;

import com.chukta.backend.model.SplitType;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record ExpenseResponse(
        Long id,
        String description,
        BigDecimal amount,
        Long paidById,
        String paidByName,
        SplitType splitType,
        Instant createdAt,
        List<SplitDetail> splits
) {
    public record SplitDetail(Long userId, String userName, BigDecimal amount) {}
}
