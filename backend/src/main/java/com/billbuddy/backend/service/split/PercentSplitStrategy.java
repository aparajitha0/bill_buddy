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
public class PercentSplitStrategy implements SplitStrategy {

    @Override
    public SplitType getSupportedType() {
        return SplitType.PERCENT;
    }

    @Override
    public List<ExpenseSplit> calculateSplits(BigDecimal totalAmount, List<SplitInput> inputs, Map<Long, User> memberMap) {
        if (inputs == null || inputs.isEmpty()) {
            throw new IllegalArgumentException("Percent split requires percentages for members.");
        }
        BigDecimal totalPercent = BigDecimal.ZERO;
        BigDecimal allocated = BigDecimal.ZERO;
        List<ExpenseSplit> splits = new ArrayList<>();

        for (int i = 0; i < inputs.size(); i++) {
            SplitInput input = inputs.get(i);
            User user = memberMap.get(input.userId());
            if (user == null) {
                throw new IllegalArgumentException("User " + input.userId() + " is not a member of this group.");
            }
            if (input.value() == null || input.value().compareTo(BigDecimal.ZERO) < 0) {
                throw new IllegalArgumentException("Percentage must be non-negative.");
            }
            totalPercent = totalPercent.add(input.value());

            BigDecimal share;
            if (i == inputs.size() - 1) {
                share = totalAmount.subtract(allocated);
            } else {
                share = totalAmount.multiply(input.value())
                        .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
                allocated = allocated.add(share);
            }

            ExpenseSplit split = new ExpenseSplit();
            split.setUser(user);
            split.setAmount(share);
            splits.add(split);
        }

        if (totalPercent.compareTo(BigDecimal.valueOf(100)) != 0) {
            throw new IllegalArgumentException("Percentages must add up to 100 (got " + totalPercent + ").");
        }
        return splits;
    }
}
