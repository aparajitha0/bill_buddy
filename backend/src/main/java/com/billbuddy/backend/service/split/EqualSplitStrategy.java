package com.billbuddy.backend.service.split;

import com.billbuddy.backend.dto.SplitInput;
import com.billbuddy.backend.model.ExpenseSplit;
import com.billbuddy.backend.model.SplitType;
import com.billbuddy.backend.model.User;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Component
public class EqualSplitStrategy implements SplitStrategy {

    @Override
    public SplitType getSupportedType() {
        return SplitType.EQUAL;
    }

    @Override
    public List<ExpenseSplit> calculateSplits(BigDecimal totalAmount, List<SplitInput> inputs, Map<Long, User> memberMap) {
        if (inputs == null || inputs.isEmpty()) {
            throw new IllegalArgumentException("At least one member must be selected for an equal split.");
        }
        int count = inputs.size();
        BigDecimal baseShare = totalAmount.divide(BigDecimal.valueOf(count), 2, RoundingMode.DOWN);
        BigDecimal remainder = totalAmount.subtract(baseShare.multiply(BigDecimal.valueOf(count)));

        List<ExpenseSplit> splits = new ArrayList<>();
        for (int i = 0; i < count; i++) {
            User user = getValidMember(inputs.get(i).userId(), memberMap);
            ExpenseSplit split = new ExpenseSplit();
            split.setUser(user);
            split.setAmount(i == 0 ? baseShare.add(remainder) : baseShare);
            splits.add(split);
        }
        return splits;
    }

    private User getValidMember(Long userId, Map<Long, User> memberMap) {
        User user = memberMap.get(userId);
        if (user == null) {
            throw new IllegalArgumentException("User " + userId + " is not a member of this group.");
        }
        return user;
    }
}
