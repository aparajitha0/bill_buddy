package com.billbuddy.backend.service.split;

import com.billbuddy.backend.dto.SplitInput;
import com.billbuddy.backend.model.ExpenseSplit;
import com.billbuddy.backend.model.SplitType;
import com.billbuddy.backend.model.User;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Component
public class ExactSplitStrategy implements SplitStrategy {

    @Override
    public SplitType getSupportedType() {
        return SplitType.EXACT;
    }

    @Override
    public List<ExpenseSplit> calculateSplits(BigDecimal totalAmount, List<SplitInput> inputs, Map<Long, User> memberMap) {
        if (inputs == null || inputs.isEmpty()) {
            throw new IllegalArgumentException("Exact split requires amounts for members.");
        }
        BigDecimal sum = BigDecimal.ZERO;
        List<ExpenseSplit> splits = new ArrayList<>();

        for (SplitInput input : inputs) {
            User user = memberMap.get(input.userId());
            if (user == null) {
                throw new IllegalArgumentException("User " + input.userId() + " is not a member of this group.");
            }
            if (input.value() == null || input.value().compareTo(BigDecimal.ZERO) < 0) {
                throw new IllegalArgumentException("Split amount must be non-negative.");
            }
            sum = sum.add(input.value());
            ExpenseSplit split = new ExpenseSplit();
            split.setUser(user);
            split.setAmount(input.value());
            splits.add(split);
        }

        if (sum.compareTo(totalAmount) != 0) {
            throw new IllegalArgumentException("Exact splits (" + sum + ") do not equal total amount (" + totalAmount + ").");
        }
        return splits;
    }
}
