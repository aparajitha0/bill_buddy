package com.billbuddy.backend.controller;

import com.billbuddy.backend.dto.BalanceResponse;
import com.billbuddy.backend.dto.CreateSettlementRequest;
import com.billbuddy.backend.dto.SettlementResponse;
import com.billbuddy.backend.service.BalanceAndSettlementService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/groups/{groupId}")
public class BalanceAndSettlementController {

    private final BalanceAndSettlementService service;

    public BalanceAndSettlementController(BalanceAndSettlementService service) {
        this.service = service;
    }

    @GetMapping("/balances")
    public BalanceResponse getBalances(@AuthenticationPrincipal Long userId,
                                       @PathVariable Long groupId) {
        return service.getBalances(userId, groupId);
    }

    @PostMapping("/settlements")
    @ResponseStatus(HttpStatus.CREATED)
    public SettlementResponse settle(@AuthenticationPrincipal Long userId,
                                     @PathVariable Long groupId,
                                     @Valid @RequestBody CreateSettlementRequest request) {
        return service.recordSettlement(userId, groupId, request);
    }

    @GetMapping("/settlements")
    public List<SettlementResponse> listSettlements(@AuthenticationPrincipal Long userId,
                                                    @PathVariable Long groupId) {
        return service.listSettlements(userId, groupId);
    }
}
