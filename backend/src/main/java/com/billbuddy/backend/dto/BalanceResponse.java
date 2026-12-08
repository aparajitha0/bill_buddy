package com.billbuddy.backend.dto;

import java.math.BigDecimal;
import java.util.List;

public record BalanceResponse(
        List<MemberBalance> netBalances,
        List<SimplifiedDebt> simplifiedDebts
) {
    public record MemberBalance(Long userId, String userName, BigDecimal netBalance) {}
    public record SimplifiedDebt(Long fromUserId, String fromUserName, Long toUserId, String toUserName, BigDecimal amount) {}
}
