package com.billbuddy.backend.service;

import com.billbuddy.backend.dto.CreateExpenseRequest;
import com.billbuddy.backend.dto.ExpenseResponse;
import com.billbuddy.backend.model.*;
import com.billbuddy.backend.repository.ExpenseGroupRepository;
import com.billbuddy.backend.repository.ExpenseRepository;
import com.billbuddy.backend.service.split.SplitStrategy;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class ExpenseService {

    private final ExpenseRepository expenseRepository;
    private final ExpenseGroupRepository groupRepository;
    private final Map<SplitType, SplitStrategy> strategies = new EnumMap<>(SplitType.class);

    public ExpenseService(ExpenseRepository expenseRepository,
                          ExpenseGroupRepository groupRepository,
                          List<SplitStrategy> strategyList) {
        this.expenseRepository = expenseRepository;
        this.groupRepository = groupRepository;
        for (SplitStrategy strategy : strategyList) {
            strategies.put(strategy.getSupportedType(), strategy);
        }
    }

    @Transactional
    public ExpenseResponse create(Long currentUserId, Long groupId, CreateExpenseRequest request) {
        ExpenseGroup group = getGroupIfMember(currentUserId, groupId);

        Map<Long, User> memberMap = group.getMembers().stream()
                .collect(Collectors.toMap(User::getId, Function.identity()));

        User payer = memberMap.get(request.paidByUserId());
        if (payer == null) {
            throw new IllegalArgumentException("Payer must be a member of the group.");
        }

        SplitStrategy strategy = strategies.get(request.splitType());
        if (strategy == null) {
            throw new IllegalArgumentException("Unsupported split type: " + request.splitType());
        }

        List<ExpenseSplit> calculatedSplits = strategy.calculateSplits(request.amount(), request.splits(), memberMap);

        Expense expense = new Expense();
        expense.setGroup(group);
        expense.setPaidBy(payer);
        expense.setDescription(request.description().trim());
        expense.setAmount(request.amount());
        expense.setSplitType(request.splitType());

        for (ExpenseSplit split : calculatedSplits) {
            expense.addSplit(split);
        }

        Expense saved = expenseRepository.save(expense);
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<ExpenseResponse> listForGroup(Long currentUserId, Long groupId) {
        getGroupIfMember(currentUserId, groupId);
        return expenseRepository.findByGroupIdOrderByCreatedAtDesc(groupId).stream()
                .map(this::toResponse)
                .toList();
    }

    private ExpenseGroup getGroupIfMember(Long userId, Long groupId) {
        ExpenseGroup group = groupRepository.findById(groupId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Group not found"));
        boolean isMember = group.getMembers().stream().anyMatch(u -> u.getId().equals(userId));
        if (!isMember) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not a member of this group");
        }
        return group;
    }

    private ExpenseResponse toResponse(Expense e) {
        List<ExpenseResponse.SplitDetail> splitDetails = e.getSplits().stream()
                .map(s -> new ExpenseResponse.SplitDetail(
                        s.getUser().getId(),
                        s.getUser().getName(),
                        s.getAmount()))
                .toList();

        return new ExpenseResponse(
                e.getId(),
                e.getDescription(),
                e.getAmount(),
                e.getPaidBy().getId(),
                e.getPaidBy().getName(),
                e.getSplitType(),
                e.getCreatedAt(),
                splitDetails
        );
    }
}
