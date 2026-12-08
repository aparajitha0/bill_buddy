package com.billbuddy.backend.service;

import com.billbuddy.backend.dto.BalanceResponse;
import com.billbuddy.backend.dto.CreateSettlementRequest;
import com.billbuddy.backend.dto.SettlementResponse;
import com.billbuddy.backend.model.*;
import com.billbuddy.backend.repository.ExpenseGroupRepository;
import com.billbuddy.backend.repository.ExpenseRepository;
import com.billbuddy.backend.repository.SettlementRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.*;

@Service
public class BalanceAndSettlementService {

    private final ExpenseGroupRepository groupRepository;
    private final ExpenseRepository expenseRepository;
    private final SettlementRepository settlementRepository;

    public BalanceAndSettlementService(ExpenseGroupRepository groupRepository,
                                       ExpenseRepository expenseRepository,
                                       SettlementRepository settlementRepository) {
        this.groupRepository = groupRepository;
        this.expenseRepository = expenseRepository;
        this.settlementRepository = settlementRepository;
    }

    @Transactional(readOnly = true)
    public BalanceResponse getBalances(Long currentUserId, Long groupId) {
        ExpenseGroup group = getGroupIfMember(currentUserId, groupId);

        Map<Long, User> users = new HashMap<>();
        Map<Long, BigDecimal> net = new HashMap<>();

        for (User member : group.getMembers()) {
            users.put(member.getId(), member);
            net.put(member.getId(), BigDecimal.ZERO);
        }

        for (Expense expense : expenseRepository.findByGroupIdOrderByCreatedAtDesc(groupId)) {
            Long payerId = expense.getPaidBy().getId();
            net.merge(payerId, expense.getAmount(), BigDecimal::add);

            for (ExpenseSplit split : expense.getSplits()) {
                Long debtorId = split.getUser().getId();
                net.merge(debtorId, split.getAmount().negate(), BigDecimal::add);
            }
        }

        for (Settlement s : settlementRepository.findByGroupIdOrderByCreatedAtDesc(groupId)) {
            net.merge(s.getFromUser().getId(), s.getAmount(), BigDecimal::add);
            net.merge(s.getToUser().getId(), s.getAmount().negate(), BigDecimal::add);
        }

        List<BalanceResponse.MemberBalance> memberBalances = new ArrayList<>();
        PriorityQueue<Map.Entry<Long, BigDecimal>> creditors =
                new PriorityQueue<>((a, b) -> b.getValue().compareTo(a.getValue()));
        PriorityQueue<Map.Entry<Long, BigDecimal>> debtors =
                new PriorityQueue<>(Map.Entry.comparingByValue());

        for (Map.Entry<Long, BigDecimal> entry : net.entrySet()) {
            User u = users.get(entry.getKey());
            BigDecimal bal = entry.getValue();
            memberBalances.add(new BalanceResponse.MemberBalance(u.getId(), u.getName(), bal));

            if (bal.compareTo(BigDecimal.ZERO) > 0) {
                creditors.add(Map.entry(u.getId(), bal));
            } else if (bal.compareTo(BigDecimal.ZERO) < 0) {
                debtors.add(Map.entry(u.getId(), bal));
            }
        }

        List<BalanceResponse.SimplifiedDebt> simplified = new ArrayList<>();
        while (!creditors.isEmpty() && !debtors.isEmpty()) {
            var cred = creditors.poll();
            var debt = debtors.poll();

            BigDecimal oweAmount = debt.getValue().abs();
            BigDecimal settleAmount = cred.getValue().min(oweAmount);

            User from = users.get(debt.getKey());
            User to = users.get(cred.getKey());
            simplified.add(new BalanceResponse.SimplifiedDebt(
                    from.getId(), from.getName(),
                    to.getId(), to.getName(),
                    settleAmount
            ));

            BigDecimal credRemaining = cred.getValue().subtract(settleAmount);
            BigDecimal debtRemaining = debt.getValue().add(settleAmount);

            if (credRemaining.compareTo(BigDecimal.ZERO) > 0) {
                creditors.add(Map.entry(cred.getKey(), credRemaining));
            }
            if (debtRemaining.compareTo(BigDecimal.ZERO) < 0) {
                debtors.add(Map.entry(debt.getKey(), debtRemaining));
            }
        }

        return new BalanceResponse(memberBalances, simplified);
    }

    @Transactional
    public SettlementResponse recordSettlement(Long currentUserId, Long groupId, CreateSettlementRequest request) {
        ExpenseGroup group = getGroupIfMember(currentUserId, groupId);

        if (request.fromUserId().equals(request.toUserId())) {
            throw new IllegalArgumentException("Cannot settle up with yourself.");
        }

        User fromUser = group.getMembers().stream()
                .filter(u -> u.getId().equals(request.fromUserId()))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Payer is not a group member."));

        User toUser = group.getMembers().stream()
                .filter(u -> u.getId().equals(request.toUserId()))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Receiver is not a group member."));

        Settlement settlement = new Settlement();
        settlement.setGroup(group);
        settlement.setFromUser(fromUser);
        settlement.setToUser(toUser);
        settlement.setAmount(request.amount());

        Settlement saved = settlementRepository.save(settlement);
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<SettlementResponse> listSettlements(Long currentUserId, Long groupId) {
        getGroupIfMember(currentUserId, groupId);
        return settlementRepository.findByGroupIdOrderByCreatedAtDesc(groupId).stream()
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

    private SettlementResponse toResponse(Settlement s) {
        return new SettlementResponse(
                s.getId(),
                s.getFromUser().getId(),
                s.getFromUser().getName(),
                s.getToUser().getId(),
                s.getToUser().getName(),
                s.getAmount(),
                s.getCreatedAt()
        );
    }
}
