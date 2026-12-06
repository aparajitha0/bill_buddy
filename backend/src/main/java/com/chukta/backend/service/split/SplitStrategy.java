package com.chukta.backend.service.split;

import com.chukta.backend.dto.SplitInput;
import com.chukta.backend.model.ExpenseSplit;
import com.chukta.backend.model.SplitType;
import com.chukta.backend.model.User;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

public interface SplitStrategy {
    SplitType getSupportedType();
    List<ExpenseSplit> calculateSplits(BigDecimal totalAmount, List<SplitInput> inputs, Map<Long, User> memberMap);
}
