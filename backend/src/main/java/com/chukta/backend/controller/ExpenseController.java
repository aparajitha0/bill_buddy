package com.chukta.backend.controller;

import com.chukta.backend.dto.CreateExpenseRequest;
import com.chukta.backend.dto.ExpenseResponse;
import com.chukta.backend.service.ExpenseService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/groups/{groupId}/expenses")
public class ExpenseController {

    private final ExpenseService expenseService;

    public ExpenseController(ExpenseService expenseService) {
        this.expenseService = expenseService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ExpenseResponse create(@AuthenticationPrincipal Long userId,
                                  @PathVariable Long groupId,
                                  @Valid @RequestBody CreateExpenseRequest request) {
        return expenseService.create(userId, groupId, request);
    }

    @GetMapping
    public List<ExpenseResponse> list(@AuthenticationPrincipal Long userId,
                                      @PathVariable Long groupId) {
        return expenseService.listForGroup(userId, groupId);
    }
}
