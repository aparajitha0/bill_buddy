import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { AlertCircle, Check, Loader2, X } from 'lucide-react';
import { ApiError, billBuddyApi } from '../services/api';
import type {
  CreateExpenseSplitInput,
  Expense,
  SplitType,
  User,
} from '../types/api';
import { formatINR, getInitials } from '../utils/format';

interface AddExpenseModalProps {
  groupId: number;
  members: User[];
  currentUserId: number;
  onClose: () => void;
  onCreated: (expense: Expense) => void;
  onUnauthorized: () => void;
}

const SPLIT_MODES: { id: SplitType; label: string }[] = [
  { id: 'EQUAL', label: 'Equal' },
  { id: 'EXACT', label: 'Exact (₹)' },
  { id: 'PERCENT', label: 'Percent (%)' },
];

export function AddExpenseModal({
  groupId,
  members,
  currentUserId,
  onClose,
  onCreated,
  onUnauthorized,
}: AddExpenseModalProps) {
  const defaultPayer = useMemo(() => {
    const found = members.find((m) => m.id === currentUserId);
    return found ? found.id : (members[0]?.id ?? currentUserId);
  }, [members, currentUserId]);

  const [description, setDescription] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [paidByUserId, setPaidByUserId] = useState<number>(defaultPayer);
  const [splitType, setSplitType] = useState<SplitType>('EQUAL');

  const [equalSelected, setEqualSelected] = useState<Record<number, boolean>>(
    () => {
      const initial: Record<number, boolean> = {};
      members.forEach((m) => {
        initial[m.id] = true;
      });
      return initial;
    },
  );

  const [exactValues, setExactValues] = useState<Record<number, string>>(() => {
    const initial: Record<number, string> = {};
    members.forEach((m) => {
      initial[m.id] = '';
    });
    return initial;
  });

  const [percentValues, setPercentValues] = useState<Record<number, string>>(
    () => {
      const initial: Record<number, string> = {};
      members.forEach((m) => {
        initial[m.id] = '';
      });
      return initial;
    },
  );

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, submitting]);

  const parsedAmount = useMemo(() => {
    const num = Number.parseFloat(amountInput);
    return Number.isFinite(num) && num > 0 ? num : 0;
  }, [amountInput]);

  const selectedEqualIds = useMemo(
    () => members.filter((m) => equalSelected[m.id]).map((m) => m.id),
    [members, equalSelected],
  );

  const equalPerPerson =
    selectedEqualIds.length > 0 ? parsedAmount / selectedEqualIds.length : 0;

  const exactSum = useMemo(() => {
    return members.reduce((acc, m) => {
      const v = Number.parseFloat(exactValues[m.id] || '0');
      return acc + (Number.isFinite(v) && v > 0 ? v : 0);
    }, 0);
  }, [members, exactValues]);

  const percentSum = useMemo(() => {
    return members.reduce((acc, m) => {
      const v = Number.parseFloat(percentValues[m.id] || '0');
      return acc + (Number.isFinite(v) && v > 0 ? v : 0);
    }, 0);
  }, [members, percentValues]);

  const toggleEqualMember = (userId: number) => {
    setEqualSelected((prev) => ({ ...prev, [userId]: !prev[userId] }));
  };

  const selectAllEqual = () => {
    const next: Record<number, boolean> = {};
    members.forEach((m) => {
      next[m.id] = true;
    });
    setEqualSelected(next);
  };

  const distributeExactEqually = () => {
    if (members.length === 0 || parsedAmount <= 0) return;
    const baseCents = Math.floor((parsedAmount * 100) / members.length);
    const totalCents = Math.round(parsedAmount * 100);
    const remainder = totalCents - baseCents * members.length;

    const next: Record<number, string> = {};
    members.forEach((m, idx) => {
      const memberCents = baseCents + (idx < remainder ? 1 : 0);
      next[m.id] = (memberCents / 100).toFixed(2);
    });
    setExactValues(next);
  };

  const distributePercentEqually = () => {
    if (members.length === 0) return;
    const baseBps = Math.floor(10000 / members.length);
    const remainder = 10000 - baseBps * members.length;

    const next: Record<number, string> = {};
    members.forEach((m, idx) => {
      const bps = baseBps + (idx < remainder ? 1 : 0);
      next[m.id] = (bps / 100).toFixed(2);
    });
    setPercentValues(next);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedDesc = description.trim();
    if (!trimmedDesc) {
      setError('Please enter an expense description.');
      return;
    }

    if (parsedAmount <= 0) {
      setError('Please enter an amount greater than ₹0.00.');
      return;
    }

    let splits: CreateExpenseSplitInput[] = [];

    if (splitType === 'EQUAL') {
      if (selectedEqualIds.length === 0) {
        setError('Select at least one member to split this expense.');
        return;
      }
      splits = selectedEqualIds.map((userId) => ({ userId, value: null }));
    } else if (splitType === 'EXACT') {
      const entries = members
        .map((m) => ({
          userId: m.id,
          value: Number.parseFloat(exactValues[m.id] || '0'),
        }))
        .filter((entry) => Number.isFinite(entry.value) && entry.value > 0);

      if (entries.length === 0) {
        setError('Enter exact rupee amounts for at least one member.');
        return;
      }
      const sum = entries.reduce((acc, item) => acc + item.value, 0);
      if (Math.abs(sum - parsedAmount) > 0.01) {
        setError(
          `Exact amounts (${formatINR(sum)}) must add up to ${formatINR(parsedAmount)}.`,
        );
        return;
      }
      splits = entries.map((entry) => ({
        userId: entry.userId,
        value: Number(entry.value.toFixed(2)),
      }));
    } else if (splitType === 'PERCENT') {
      const entries = members
        .map((m) => ({
          userId: m.id,
          value: Number.parseFloat(percentValues[m.id] || '0'),
        }))
        .filter((entry) => Number.isFinite(entry.value) && entry.value > 0);

      if (entries.length === 0) {
        setError('Enter percentages for at least one member.');
        return;
      }
      const sum = entries.reduce((acc, item) => acc + item.value, 0);
      if (Math.abs(sum - 100) > 0.01) {
        setError(
          `Percentages currently total ${sum.toFixed(2)}% and must equal 100%.`,
        );
        return;
      }
      splits = entries.map((entry) => ({
        userId: entry.userId,
        value: Number(entry.value.toFixed(2)),
      }));
    }

    setSubmitting(true);
    try {
      const created = await billBuddyApi.createExpense(groupId, {
        description: trimmedDesc,
        amount: Number(parsedAmount.toFixed(2)),
        paidByUserId,
        splitType,
        splits,
      });
      onCreated(created);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onUnauthorized();
        return;
      }
      setError(
        err instanceof Error ? err.message : 'Unable to save expense.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const exactRemaining = parsedAmount - exactSum;
  const percentRemaining = 100 - percentSum;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-expense-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C0C0E]/80 p-4 backdrop-blur-md"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) {
          onClose();
        }
      }}
    >
      <div className="glass-panel max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl p-6 sm:p-7">
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#8A76A3]/18 pb-4">
          <div>
            <h2
              id="add-expense-title"
              className="font-display text-2xl font-semibold text-[#B49FCC]"
            >
              Add Expense
            </h2>
            <p className="mt-1 text-sm text-[#9C88B5]">
              Record a shared bill in Indian Rupees (₹).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close modal"
            className="rounded-lg p-2 text-[#8874A1] transition-colors hover:bg-[#6B5B7B]/25 hover:text-[#B49FCC] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#E295A8]/35 bg-[#E295A8]/10 px-4 py-3 text-sm text-[#F5C6D2]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E295A8]" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-5" noValidate>
          {/* Description */}
          <div>
            <label
              htmlFor="expense-desc"
              className="mb-1.5 block text-sm font-medium text-[#A28EBB]"
            >
              Description
            </label>
            <input
              id="expense-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Dinner at Baga, Cab to Airport, Groceries"
              required
              autoFocus
              className="glass-input w-full rounded-xl px-4 py-2.5 text-sm"
            />
          </div>

          {/* Amount + Paid By */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="expense-amount"
                className="mb-1.5 block text-sm font-medium text-[#A28EBB]"
              >
                Amount (₹)
              </label>
              <div className="relative">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-sm font-semibold text-[#F2C14E]"
                >
                  ₹
                </span>
                <input
                  id="expense-amount"
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0.01"
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  placeholder="0.00"
                  required
                  className="glass-input w-full rounded-xl py-2.5 pl-8 pr-4 font-mono text-sm tabular-nums"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="expense-payer"
                className="mb-1.5 block text-sm font-medium text-[#A28EBB]"
              >
                Paid by
              </label>
              <select
                id="expense-payer"
                value={paidByUserId}
                onChange={(e) => setPaidByUserId(Number(e.target.value))}
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              >
                {members.map((member) => (
                  <option
                    key={member.id}
                    value={member.id}
                    className="bg-[#161618] text-[#B49FCC]"
                  >
                    {member.name}
                    {member.id === currentUserId ? ' (You)' : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Split Type Segmented Selector */}
          <div>
            <span className="mb-1.5 block text-sm font-medium text-[#A28EBB]">
              Split method
            </span>
            <div
              role="tablist"
              aria-label="Split type"
              className="grid grid-cols-3 gap-1 rounded-xl border border-[#8A76A3]/18 bg-[#121215]/75 p-1"
            >
              {SPLIT_MODES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={splitType === item.id}
                  onClick={() => {
                    setSplitType(item.id);
                    setError(null);
                  }}
                  className={`rounded-lg px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap sm:text-sm cursor-pointer ${
                    splitType === item.id
                      ? 'bg-[#6B5B7B]/45 text-[#C4B2DC]'
                      : 'text-[#8874A1] hover:text-[#B49FCC]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Member Split Controls */}
          <div className="border-t border-[#8A76A3]/16 pt-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-[#B49FCC]">
                {splitType === 'EQUAL'
                  ? 'Split equally among'
                  : splitType === 'EXACT'
                    ? 'Enter exact share per member'
                    : 'Enter percentage share per member'}
              </span>

              {splitType === 'EQUAL' && (
                <button
                  type="button"
                  onClick={selectAllEqual}
                  className="text-xs font-medium text-[#A28EBB] hover:text-[#F2C14E] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Select all
                </button>
              )}

              {splitType === 'EXACT' && parsedAmount > 0 && (
                <button
                  type="button"
                  onClick={distributeExactEqually}
                  className="text-xs font-medium text-[#A28EBB] hover:text-[#F2C14E] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Fill equally
                </button>
              )}

              {splitType === 'PERCENT' && (
                <button
                  type="button"
                  onClick={distributePercentEqually}
                  className="text-xs font-medium text-[#A28EBB] hover:text-[#F2C14E] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Distribute 100%
                </button>
              )}
            </div>

            <div className="divide-y divide-[#8A76A3]/14 border-y border-[#8A76A3]/14">
              {members.map((member) => {
                const isChecked = Boolean(equalSelected[member.id]);
                const pctVal = Number.parseFloat(percentValues[member.id] || '0');
                const computedPctRupees =
                  Number.isFinite(pctVal) && pctVal > 0
                    ? (pctVal / 100) * parsedAmount
                    : 0;

                return (
                  <div
                    key={member.id}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      {splitType === 'EQUAL' ? (
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={isChecked}
                          onClick={() => toggleEqualMember(member.id)}
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors cursor-pointer ${
                            isChecked
                              ? 'border-[#F2C14E] bg-[#F2C14E] text-[#141417]'
                              : 'border-[#8874A1]/60 bg-transparent text-transparent'
                          }`}
                        >
                          <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                        </button>
                      ) : (
                        <span
                          aria-hidden="true"
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#8A76A3]/25 bg-[#6B5B7B]/40 font-display text-[11px] font-semibold text-[#C4B2DC]"
                        >
                          {getInitials(member.name)}
                        </span>
                      )}

                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[#B49FCC]">
                          {member.name}
                          {member.id === currentUserId ? (
                            <span className="ml-1.5 text-xs font-normal text-[#8874A1]">
                              (You)
                            </span>
                          ) : null}
                        </p>
                      </div>
                    </div>

                    {splitType === 'EQUAL' && (
                      <span
                        className={`font-mono text-sm tabular-nums ${
                          isChecked ? 'text-[#F2C14E]' : 'text-[#6B5B7B]'
                        }`}
                      >
                        {isChecked ? formatINR(equalPerPerson) : '₹0.00'}
                      </span>
                    )}

                    {splitType === 'EXACT' && (
                      <div className="relative w-32 shrink-0">
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono text-xs text-[#8874A1]"
                        >
                          ₹
                        </span>
                        <input
                          type="number"
                          inputMode="decimal"
                          step="0.01"
                          min="0"
                          aria-label={`Exact rupee share for ${member.name}`}
                          value={exactValues[member.id] ?? ''}
                          onChange={(e) =>
                            setExactValues((prev) => ({
                              ...prev,
                              [member.id]: e.target.value,
                            }))
                          }
                          placeholder="0.00"
                          className="glass-input w-full rounded-lg py-1.5 pl-7 pr-2.5 text-right font-mono text-sm tabular-nums"
                        />
                      </div>
                    )}

                    {splitType === 'PERCENT' && (
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="hidden font-mono text-xs tabular-nums text-[#8874A1] sm:inline">
                          {formatINR(computedPctRupees)}
                        </span>
                        <div className="relative w-24">
                          <input
                            type="number"
                            inputMode="decimal"
                            step="0.01"
                            min="0"
                            max="100"
                            aria-label={`Percentage share for ${member.name}`}
                            value={percentValues[member.id] ?? ''}
                            onChange={(e) =>
                              setPercentValues((prev) => ({
                                ...prev,
                                [member.id]: e.target.value,
                              }))
                            }
                            placeholder="0"
                            className="glass-input w-full rounded-lg py-1.5 pl-2.5 pr-7 text-right font-mono text-sm tabular-nums"
                          />
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 font-mono text-xs text-[#8874A1]"
                          >
                            %
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Live Split Summary Row */}
            <div className="mt-3 flex items-center justify-between text-xs">
              {splitType === 'EQUAL' && (
                <>
                  <span className="text-[#9C88B5]">
                    Selected: {selectedEqualIds.length} of {members.length}
                  </span>
                  <span className="font-mono tabular-nums text-[#F2C14E]">
                    {formatINR(equalPerPerson)} / person
                  </span>
                </>
              )}

              {splitType === 'EXACT' && (
                <>
                  <span className="text-[#9C88B5]">
                    Assigned:{' '}
                    <span className="font-mono tabular-nums text-[#B49FCC]">
                      {formatINR(exactSum)}
                    </span>{' '}
                    of{' '}
                    <span className="font-mono tabular-nums text-[#B49FCC]">
                      {formatINR(parsedAmount)}
                    </span>
                  </span>
                  <span
                    className={`font-mono tabular-nums ${
                      Math.abs(exactRemaining) <= 0.01 && parsedAmount > 0
                        ? 'text-[#F2C14E]'
                        : 'text-[#E295A8]'
                    }`}
                  >
                    {Math.abs(exactRemaining) <= 0.01 && parsedAmount > 0
                      ? 'Matched'
                      : exactRemaining > 0
                        ? `${formatINR(exactRemaining)} left`
                        : `${formatINR(Math.abs(exactRemaining))} over`}
                  </span>
                </>
              )}

              {splitType === 'PERCENT' && (
                <>
                  <span className="text-[#9C88B5]">
                    Total assigned:{' '}
                    <span className="font-mono tabular-nums text-[#B49FCC]">
                      {percentSum.toFixed(2)}%
                    </span>{' '}
                    of 100%
                  </span>
                  <span
                    className={`font-mono tabular-nums ${
                      Math.abs(percentRemaining) <= 0.01
                        ? 'text-[#F2C14E]'
                        : 'text-[#E295A8]'
                    }`}
                  >
                    {Math.abs(percentRemaining) <= 0.01
                      ? '100% matched'
                      : percentRemaining > 0
                        ? `${percentRemaining.toFixed(2)}% left`
                        : `${Math.abs(percentRemaining).toFixed(2)}% over`}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Footer Buttons */}
          <div className="flex items-center justify-end gap-3 border-t border-[#8A76A3]/18 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-xl border border-[#8A76A3]/26 px-4 py-2.5 text-sm font-medium text-[#A28EBB] transition-colors hover:border-[#B49FCC]/50 hover:text-[#C4B2DC] whitespace-nowrap cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-[#F2C14E] px-5 py-2.5 text-sm font-semibold text-[#141417] transition-colors hover:bg-[#F7D174] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2C14E] disabled:cursor-not-allowed disabled:opacity-65 whitespace-nowrap cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <span>Save Expense</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
