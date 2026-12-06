import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Plus,
  Receipt,
  RefreshCw,
  Scale,
  UserPlus,
  History,
} from 'lucide-react';
import { ApiError, billBuddyApi } from '../services/api';
import type {
  BalancesResponse,
  Expense,
  Group,
  Settlement,
  SimplifiedDebt,
  User,
} from '../types/api';
import {
  formatDate,
  formatDateTime,
  formatINR,
  getInitials,
} from '../utils/format';
import { AddExpenseModal } from './AddExpenseModal';

interface GroupDetailProps {
  initialGroup: Group;
  currentUser: User;
  onBack: () => void;
  onGroupUpdated: (group: Group) => void;
  onUnauthorized: () => void;
}

type DetailTab = 'expenses' | 'balances' | 'settlements';

const SPLIT_LABEL: Record<string, string> = {
  EQUAL: 'Equal split',
  EXACT: 'Exact split',
  PERCENT: 'Percent split',
};

export function GroupDetail({
  initialGroup,
  currentUser,
  onBack,
  onGroupUpdated,
  onUnauthorized,
}: GroupDetailProps) {
  const [group, setGroup] = useState<Group>(initialGroup);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [balances, setBalances] = useState<BalancesResponse>({
    netBalances: [],
    simplifiedDebts: [],
  });
  const [settlements, setSettlements] = useState<Settlement[]>([]);

  const [activeTab, setActiveTab] = useState<DetailTab>('expenses');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [memberEmail, setMemberEmail] = useState('');
  const [addingMember, setAddingMember] = useState(false);
  const [memberError, setMemberError] = useState<string | null>(null);
  const [memberSuccess, setMemberSuccess] = useState<string | null>(null);

  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [settlingKey, setSettlingKey] = useState<string | null>(null);
  const [settleFeedback, setSettleFeedback] = useState<string | null>(null);
  const [settleError, setSettleError] = useState<string | null>(null);

  const loadGroupWorkspace = useCallback(
    async (silent = false) => {
      if (!silent) {
        setLoading(true);
      }
      setLoadError(null);
      try {
        const [freshGroup, freshExpenses, freshBalances, freshSettlements] =
          await Promise.all([
            billBuddyApi.getGroup(initialGroup.id),
            billBuddyApi.getExpenses(initialGroup.id),
            billBuddyApi.getBalances(initialGroup.id),
            billBuddyApi.getSettlements(initialGroup.id),
          ]);

        setGroup(freshGroup);
        onGroupUpdated(freshGroup);
        setExpenses(Array.isArray(freshExpenses) ? freshExpenses : []);
        setBalances({
          netBalances: freshBalances?.netBalances ?? [],
          simplifiedDebts: freshBalances?.simplifiedDebts ?? [],
        });
        setSettlements(Array.isArray(freshSettlements) ? freshSettlements : []);
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          onUnauthorized();
          return;
        }
        setLoadError(
          err instanceof Error
            ? err.message
            : 'Unable to load group details.',
        );
      } finally {
        setLoading(false);
      }
    },
    [initialGroup.id, onGroupUpdated, onUnauthorized],
  );

  useEffect(() => {
    void loadGroupWorkspace();
  }, [loadGroupWorkspace]);

  const handleAddMember = async (e: FormEvent) => {
    e.preventDefault();
    setMemberError(null);
    setMemberSuccess(null);

    const trimmed = memberEmail.trim();
    if (!trimmed || !trimmed.includes('@')) {
      setMemberError('Enter a valid email address.');
      return;
    }

    setAddingMember(true);
    try {
      const updatedGroup = await billBuddyApi.addGroupMember(group.id, trimmed);
      setGroup(updatedGroup);
      onGroupUpdated(updatedGroup);
      setMemberEmail('');
      setMemberSuccess(`Added ${trimmed} to ${updatedGroup.name}.`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onUnauthorized();
        return;
      }
      setMemberError(
        err instanceof Error ? err.message : 'Unable to add member.',
      );
    } finally {
      setAddingMember(false);
    }
  };

  const handleExpenseCreated = async () => {
    setShowExpenseModal(false);
    await loadGroupWorkspace(true);
  };

  const handleMarkSettled = async (debt: SimplifiedDebt) => {
    const key = `${debt.fromUserId}-${debt.toUserId}-${debt.amount}`;
    setSettlingKey(key);
    setSettleError(null);
    setSettleFeedback(null);

    try {
      await billBuddyApi.createSettlement(group.id, {
        fromUserId: debt.fromUserId,
        toUserId: debt.toUserId,
        amount: debt.amount,
      });
      setSettleFeedback(
        `Recorded settlement: ${debt.fromUserName} paid ${debt.toUserName} ${formatINR(debt.amount)}.`,
      );
      await loadGroupWorkspace(true);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onUnauthorized();
        return;
      }
      setSettleError(
        err instanceof Error ? err.message : 'Could not record settlement.',
      );
    } finally {
      setSettlingKey(null);
    }
  };

  const totalSpent = expenses.reduce((sum, item) => sum + (item.amount || 0), 0);
  const members = group.members || [];

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-7 sm:px-6 sm:py-9 lg:px-8">
      {/* Top Back & Action Row */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#8A76A3]/18 pb-6 sm:flex-row sm:items-end">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#9C88B5] transition-colors hover:text-[#C4B2DC] whitespace-nowrap cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Groups</span>
          </button>

          <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight text-[#B49FCC] sm:text-4xl">
            {group.name}
          </h1>

          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#8874A1]">
            <span className="font-mono tabular-nums">
              {members.length} {members.length === 1 ? 'member' : 'members'}
            </span>
            <span aria-hidden="true">·</span>
            <span>Created {formatDate(group.createdAt)}</span>
            <span aria-hidden="true">·</span>
            <span>
              Total logged{' '}
              <strong className="font-mono font-medium tabular-nums text-[#F2C14E]">
                {formatINR(totalSpent)}
              </strong>
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowExpenseModal(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#F2C14E] px-5 py-2.5 text-sm font-semibold text-[#141417] transition-colors hover:bg-[#F7D174] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2C14E] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4 stroke-[2.25]" />
          <span>Add Expense</span>
        </button>
      </div>

      {loadError && (
        <div
          role="alert"
          className="glass-panel mt-6 flex flex-col items-start justify-between gap-4 rounded-2xl border-[#E295A8]/35 p-5 sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-2.5 text-sm text-[#F5C6D2]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E295A8]" />
            <span>{loadError}</span>
          </div>
          <button
            type="button"
            onClick={() => void loadGroupWorkspace()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#8A76A3]/30 px-3.5 py-2 text-xs font-medium text-[#B49FCC] transition-colors hover:border-[#B49FCC] hover:text-[#C4B2DC] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Main Responsive Two-Column Layout */}
      <div className="mt-7 grid grid-cols-1 gap-7 lg:grid-cols-12">
        {/* Left Main Ledger Area (8 cols) */}
        <div className="lg:col-span-8">
          {/* 3 Clean Interactive Tabs */}
          <div
            role="tablist"
            aria-label="Group sections"
            className="flex gap-1 overflow-x-auto rounded-xl border border-[#8A76A3]/18 bg-[#121215]/70 p-1 backdrop-blur-lg"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'expenses'}
              onClick={() => setActiveTab('expenses')}
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'expenses'
                  ? 'bg-[#6B5B7B]/45 text-[#C4B2DC]'
                  : 'text-[#8874A1] hover:text-[#B49FCC]'
              }`}
            >
              <Receipt className="h-4 w-4" />
              <span>Expenses</span>
              <span className="font-mono text-xs tabular-nums opacity-80">
                ({expenses.length})
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'balances'}
              onClick={() => setActiveTab('balances')}
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'balances'
                  ? 'bg-[#6B5B7B]/45 text-[#C4B2DC]'
                  : 'text-[#8874A1] hover:text-[#B49FCC]'
              }`}
            >
              <Scale className="h-4 w-4" />
              <span>Balances &amp; Settle Up</span>
              {balances.simplifiedDebts.length > 0 && (
                <span className="font-mono text-xs tabular-nums opacity-80">
                  ({balances.simplifiedDebts.length})
                </span>
              )}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'settlements'}
              onClick={() => setActiveTab('settlements')}
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'settlements'
                  ? 'bg-[#6B5B7B]/45 text-[#C4B2DC]'
                  : 'text-[#8874A1] hover:text-[#B49FCC]'
              }`}
            >
              <History className="h-4 w-4" />
              <span>Settlement History</span>
              <span className="font-mono text-xs tabular-nums opacity-80">
                ({settlements.length})
              </span>
            </button>
          </div>

          {/* Tab Panels */}
          <div className="mt-5">
            {loading ? (
              <div className="glass-panel space-y-4 rounded-2xl p-6">
                {[1, 2, 3].map((row) => (
                  <div
                    key={row}
                    className="h-16 animate-pulse rounded-xl bg-[#6B5B7B]/20"
                  />
                ))}
              </div>
            ) : activeTab === 'expenses' ? (
              <section
                aria-label="Expenses"
                className="glass-panel rounded-2xl p-5 sm:p-6"
              >
                {expenses.length === 0 ? (
                  <div className="py-12 text-center">
                    <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-[#8A76A3]/24 bg-[#6B5B7B]/25 text-[#B49FCC]">
                      <Receipt className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 font-display text-lg font-semibold text-[#B49FCC]">
                      No expenses recorded yet
                    </h3>
                    <p className="mx-auto mt-1.5 max-w-sm text-sm text-[#9C88B5]">
                      Add the first shared expense to automatically calculate
                      who owes whom in ₹.
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowExpenseModal(true)}
                      className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#F2C14E] px-4 py-2 text-sm font-semibold text-[#141417] transition-colors hover:bg-[#F7D174] cursor-pointer"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Add First Expense</span>
                    </button>
                  </div>
                ) : (
                  <ul className="divide-y divide-[#8A76A3]/16">
                    {expenses.map((expense) => (
                      <li key={expense.id} className="py-5 first:pt-1 last:pb-1">
                        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
                          <div className="min-w-0">
                            <h3 className="font-display text-lg font-semibold text-[#B49FCC]">
                              {expense.description}
                            </h3>
                            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#8874A1]">
                              <span>
                                Paid by{' '}
                                <strong className="font-medium text-[#B49FCC]">
                                  {expense.paidByName}
                                </strong>
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>
                                {SPLIT_LABEL[expense.splitType] ||
                                  expense.splitType}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{formatDate(expense.createdAt)}</span>
                            </div>
                          </div>

                          <div className="shrink-0 sm:text-right">
                            <span className="font-mono text-lg font-semibold tabular-nums text-[#F2C14E]">
                              {formatINR(expense.amount)}
                            </span>
                          </div>
                        </div>

                        {/* Split Breakdown */}
                        {expense.splits && expense.splits.length > 0 && (
                          <div className="mt-3.5 border-t border-[#8A76A3]/14 pt-3">
                            <p className="mb-2 text-xs font-medium text-[#8874A1]">
                              Split breakdown
                            </p>
                            <div className="grid grid-cols-1 gap-x-6 gap-y-1.5 sm:grid-cols-2">
                              {expense.splits.map((split) => (
                                <div
                                  key={`${expense.id}-${split.userId}`}
                                  className="flex items-center justify-between text-xs"
                                >
                                  <span className="truncate text-[#A28EBB]">
                                    {split.userName}
                                    {split.userId === currentUser.id
                                      ? ' (You)'
                                      : ''}
                                  </span>
                                  <span className="font-mono tabular-nums text-[#B49FCC]">
                                    {formatINR(split.amount)}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ) : activeTab === 'balances' ? (
              <section
                aria-label="Balances and Settle Up"
                className="space-y-6"
              >
                {settleFeedback && (
                  <div
                    role="status"
                    className="flex items-start gap-2.5 rounded-xl border border-[#F2C14E]/35 bg-[#F2C14E]/10 px-4 py-3 text-sm text-[#F7D174]"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#F2C14E]" />
                    <span>{settleFeedback}</span>
                  </div>
                )}

                {settleError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-xl border border-[#E295A8]/35 bg-[#E295A8]/10 px-4 py-3 text-sm text-[#F5C6D2]"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E295A8]" />
                    <span>{settleError}</span>
                  </div>
                )}

                {/* Simplified Debts + One-Click Mark Settled */}
                <div className="glass-panel rounded-2xl p-5 sm:p-6">
                  <div className="border-b border-[#8A76A3]/16 pb-3.5">
                    <h2 className="font-display text-lg font-semibold text-[#B49FCC]">
                      Simplified Debts
                    </h2>
                    <p className="mt-0.5 text-xs text-[#8874A1]">
                      Minimum transfers needed to bring everyone in this group
                      to zero.
                    </p>
                  </div>

                  {balances.simplifiedDebts.length === 0 ? (
                    <div className="py-9 text-center">
                      <CheckCircle2 className="mx-auto h-7 w-7 text-[#F2C14E]" />
                      <p className="mt-2.5 font-display text-base font-semibold text-[#B49FCC]">
                        All settled up
                      </p>
                      <p className="mt-1 text-xs text-[#8874A1]">
                        There are no outstanding debts in {group.name}.
                      </p>
                    </div>
                  ) : (
                    <ul className="divide-y divide-[#8A76A3]/16">
                      {balances.simplifiedDebts.map((debt) => {
                        const key = `${debt.fromUserId}-${debt.toUserId}-${debt.amount}`;
                        const isSettling = settlingKey === key;

                        return (
                          <li
                            key={key}
                            className="flex flex-col justify-between gap-3 py-4 first:pt-4 last:pb-1 sm:flex-row sm:items-center"
                          >
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2 text-sm text-[#B49FCC]">
                                <span className="font-semibold">
                                  {debt.fromUserName}
                                  {debt.fromUserId === currentUser.id
                                    ? ' (You)'
                                    : ''}
                                </span>
                                <ArrowRight className="h-3.5 w-3.5 text-[#8874A1]" />
                                <span className="font-semibold">
                                  {debt.toUserName}
                                  {debt.toUserId === currentUser.id
                                    ? ' (You)'
                                    : ''}
                                </span>
                              </div>
                              <p className="mt-0.5 text-xs text-[#8874A1]">
                                {debt.fromUserName} owes {debt.toUserName}
                              </p>
                            </div>

                            <div className="flex items-center justify-between gap-4 sm:justify-end">
                              <span className="font-mono text-base font-semibold tabular-nums text-[#F2C14E]">
                                {formatINR(debt.amount)}
                              </span>
                              <button
                                type="button"
                                disabled={isSettling}
                                onClick={() => void handleMarkSettled(debt)}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-[#F2C14E] px-3.5 py-2 text-xs font-semibold text-[#141417] transition-colors hover:bg-[#F7D174] disabled:cursor-not-allowed disabled:opacity-65 whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                {isSettling ? (
                                  <>
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    <span>Settling...</span>
                                  </>
                                ) : (
                                  <span>Mark Settled</span>
                                )}
                              </button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>

                {/* Net Balances per Member */}
                <div className="glass-panel rounded-2xl p-5 sm:p-6">
                  <div className="border-b border-[#8A76A3]/16 pb-3.5">
                    <h2 className="font-display text-lg font-semibold text-[#B49FCC]">
                      Net Balances
                    </h2>
                    <p className="mt-0.5 text-xs text-[#8874A1]">
                      Overall standing for each group member.
                    </p>
                  </div>

                  {balances.netBalances.length === 0 ? (
                    <p className="py-6 text-center text-sm text-[#8874A1]">
                      No balance activity yet.
                    </p>
                  ) : (
                    <ul className="divide-y divide-[#8A76A3]/16">
                      {balances.netBalances.map((entry) => {
                        const isPositive = entry.netBalance > 0.005;
                        const isNegative = entry.netBalance < -0.005;

                        return (
                          <li
                            key={entry.userId}
                            className="flex items-center justify-between gap-4 py-3.5 last:pb-1"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <span
                                aria-hidden="true"
                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#8A76A3]/25 bg-[#6B5B7B]/35 font-display text-xs font-semibold text-[#C4B2DC]"
                              >
                                {getInitials(entry.userName)}
                              </span>
                              <div className="min-w-0">
                                <p className="truncate text-sm font-medium text-[#B49FCC]">
                                  {entry.userName}
                                  {entry.userId === currentUser.id
                                    ? ' (You)'
                                    : ''}
                                </p>
                                <p className="text-xs text-[#8874A1]">
                                  {isPositive
                                    ? 'Gets back'
                                    : isNegative
                                      ? 'Owes group'
                                      : 'Settled up'}
                                </p>
                              </div>
                            </div>

                            <span
                              className={`font-mono text-sm font-semibold tabular-nums ${
                                isPositive
                                  ? 'text-[#F2C14E]'
                                  : isNegative
                                    ? 'text-[#E295A8]'
                                    : 'text-[#8874A1]'
                              }`}
                            >
                              {isPositive
                                ? `+${formatINR(entry.netBalance)}`
                                : formatINR(entry.netBalance)}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </section>
            ) : (
              <section
                aria-label="Settlement History"
                className="glass-panel rounded-2xl p-5 sm:p-6"
              >
                {settlements.length === 0 ? (
                  <div className="py-12 text-center">
                    <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-[#8A76A3]/22 bg-[#6B5B7B]/25 text-[#9C88B5]">
                      <History className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 font-display text-lg font-semibold text-[#B49FCC]">
                      No settlements yet
                    </h3>
                    <p className="mx-auto mt-1.5 max-w-sm text-sm text-[#9C88B5]">
                      When you mark a simplified debt as settled, the payment
                      record will appear here.
                    </p>
                  </div>
                ) : (
                  <ul className="divide-y divide-[#8A76A3]/16">
                    {settlements.map((settlement) => (
                      <li
                        key={settlement.id}
                        className="flex flex-col justify-between gap-2 py-4 first:pt-1 last:pb-1 sm:flex-row sm:items-center"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-sm text-[#B49FCC]">
                            <span className="font-semibold">
                              {settlement.fromUserName}
                            </span>
                            <span className="text-[#8874A1]">paid</span>
                            <span className="font-semibold">
                              {settlement.toUserName}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-[#8874A1]">
                            Settled on {formatDateTime(settlement.createdAt)}
                          </p>
                        </div>

                        <span className="font-mono text-base font-semibold tabular-nums text-[#F2C14E] shrink-0">
                          {formatINR(settlement.amount)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}
          </div>
        </div>

        {/* Right Side Panel: Group Members + Add Member by Email (4 cols) */}
        <aside className="lg:col-span-4">
          <div className="glass-panel rounded-2xl p-5 sm:p-6">
            <div className="flex items-baseline justify-between border-b border-[#8A76A3]/16 pb-3.5">
              <h2 className="font-display text-lg font-semibold text-[#B49FCC]">
                Group Members
              </h2>
              <span className="font-mono text-xs tabular-nums text-[#8874A1]">
                {members.length} total
              </span>
            </div>

            <ul className="mt-3 divide-y divide-[#8A76A3]/14">
              {members.map((member) => (
                <li
                  key={member.id}
                  className="flex items-center gap-3 py-3 first:pt-1"
                >
                  <span
                    aria-hidden="true"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#8A76A3]/25 bg-[#6B5B7B]/40 font-display text-xs font-semibold text-[#C4B2DC]"
                  >
                    {getInitials(member.name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-[#B49FCC]">
                      {member.name}
                      {member.id === currentUser.id ? (
                        <span className="ml-1.5 text-xs font-normal text-[#8874A1]">
                          (You)
                        </span>
                      ) : null}
                    </p>
                    <p className="truncate text-xs text-[#8874A1]">
                      {member.email}
                    </p>
                  </div>
                </li>
              ))}
            </ul>

            {/* Add Member by Email Form */}
            <div className="mt-5 border-t border-[#8A76A3]/18 pt-5">
              <h3 className="font-display text-sm font-semibold text-[#B49FCC]">
                Add Member by Email
              </h3>
              <p className="mt-1 text-xs text-[#8874A1]">
                Invite a registered BillBuddy user to this group.
              </p>

              <form onSubmit={handleAddMember} className="mt-3 space-y-2.5">
                <input
                  type="email"
                  value={memberEmail}
                  onChange={(e) => setMemberEmail(e.target.value)}
                  placeholder="friend@example.com"
                  aria-label="Member email address"
                  className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                />
                <button
                  type="submit"
                  disabled={addingMember}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#8A76A3]/35 bg-[#6B5B7B]/25 px-4 py-2.5 text-sm font-semibold text-[#C4B2DC] transition-colors hover:border-[#F2C14E]/60 hover:text-[#F2C14E] disabled:cursor-not-allowed disabled:opacity-65 cursor-pointer"
                >
                  {addingMember ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Adding...</span>
                    </>
                  ) : (
                    <>
                      <UserPlus className="h-4 w-4" />
                      <span>Add Member</span>
                    </>
                  )}
                </button>
              </form>

              {memberError && (
                <div
                  role="alert"
                  className="mt-3 flex items-start gap-2 rounded-xl border border-[#E295A8]/35 bg-[#E295A8]/10 px-3.5 py-2.5 text-xs text-[#F5C6D2]"
                >
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E295A8]" />
                  <span>{memberError}</span>
                </div>
              )}

              {memberSuccess && (
                <div
                  role="status"
                  className="mt-3 flex items-start gap-2 rounded-xl border border-[#F2C14E]/35 bg-[#F2C14E]/10 px-3.5 py-2.5 text-xs text-[#F7D174]"
                >
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F2C14E]" />
                  <span>{memberSuccess}</span>
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>

      {/* + Add Expense Modal */}
      {showExpenseModal && (
        <AddExpenseModal
          groupId={group.id}
          members={members}
          currentUserId={currentUser.id}
          onClose={() => setShowExpenseModal(false)}
          onCreated={() => void handleExpenseCreated()}
          onUnauthorized={onUnauthorized}
        />
      )}
    </main>
  );
}
