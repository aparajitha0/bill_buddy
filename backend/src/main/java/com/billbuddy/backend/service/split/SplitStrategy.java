package com.billbuddy.backend.service.split;

import com.billbuddy.backend.dto.SplitInput;
import com.billbuddy.backend.model.ExpenseSplit;
import com.billbuddy.backend.model.SplitType;
import com.billbuddy.backend.model.User;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

public interface SplitStrategy {
    SplitType getSupportedType();
    List<ExpenseSplit> calculateSplits(BigDecimal totalAmount, List<SplitInput> inputs, Map<Long, User> memberMap);
}
