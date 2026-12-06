import React, { useEffect, useState } from 'react';
import { api } from '../api';
import AddExpenseModal from './AddExpenseModal';

export default function GroupDetailPage({ groupId, currentUser, onBack }) {
  const [group, setGroup] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [balances, setBalances] = useState({ netBalances: [], simplifiedDebts: [] });
  const [settlements, setSettlements] = useState([]);
  const [tab, setTab] = useState('expenses');

  const [memberEmail, setMemberEmail] = useState('');
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [g, exp, bal, setl] = await Promise.all([
        api.getGroup(groupId),
        api.listExpenses(groupId),
        api.getBalances(groupId),
        api.listSettlements(groupId),
      ]);
      setGroup(g);
      setExpenses(exp || []);
      setBalances(bal || { netBalances: [], simplifiedDebts: [] });
      setSettlements(setl || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [groupId]);

  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!memberEmail.trim()) return;
    setError('');
    setSuccess('');
    try {
      const updated = await api.addMember(groupId, memberEmail.trim());
      setGroup(updated);
      setMemberEmail('');
      setSuccess('Member added to group!');
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSettleDebt = async (debt) => {
    setError('');
    setSuccess('');
    try {
      await api.createSettlement(groupId, {
        fromUserId: debt.fromUserId,
        toUserId: debt.toUserId,
        amount: debt.amount,
      });
      setSuccess(`Recorded ₹${debt.amount} payment from ${debt.fromUserName} to ${debt.toUserName}!`);
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading && !group) {
    return <div className="container"><p className="muted">Loading group details...</p></div>;
  }

  return (
    <div className="container">
      <div className="row-between" style={{ marginBottom: '1rem' }}>
        <button className="btn btn-outline btn-sm" onClick={onBack}>
          ← Back to Groups
        </button>
        <button className="btn" onClick={() => setShowAddExpense(true)}>
          + Add Expense
        </button>
      </div>

      {error && <div className="error-banner">{error}</div>}
      {success && <div className="success-banner">{success}</div>}

      {group && (
        <div className="card">
          <div className="row-between">
            <div>
              <h2>{group.name}</h2>
              <p className="muted">
                Members ({group.members?.length || 0}):{' '}
                {group.members?.map((m) => `${m.name} (${m.email})`).join(', ')}
              </p>
            </div>
          </div>

          <form className="row" style={{ marginTop: '0.9rem' }} onSubmit={handleAddMember}>
            <input
              type="email"
              placeholder="Add friend by registered email..."
              value={memberEmail}
              onChange={(e) => setMemberEmail(e.target.value)}
              required
            />
            <button className="btn btn-outline" type="submit" style={{ whiteSpace: 'nowrap' }}>
              + Add Member
            </button>
          </form>
        </div>
      )}

      <div className="tabs">
        <button
          className={`tab ${tab === 'expenses' ? 'active' : ''}`}
          onClick={() => setTab('expenses')}
        >
          Expenses ({expenses.length})
        </button>
        <button
          className={`tab ${tab === 'balances' ? 'active' : ''}`}
          onClick={() => setTab('balances')}
        >
          Balances & Settle Up ({balances.simplifiedDebts?.length || 0})
        </button>
        <button
          className={`tab ${tab === 'settlements' ? 'active' : ''}`}
          onClick={() => setTab('settlements')}
        >
          Settlement History ({settlements.length})
        </button>
      </div>

      {tab === 'expenses' && (
        <div>
          {expenses.length === 0 ? (
            <div className="card">
              <p className="muted">No expenses yet. Click "+ Add Expense" to log the first bill.</p>
            </div>
          ) : (
            expenses.map((exp) => (
              <div key={exp.id} className="card">
                <div className="row-between">
                  <div>
                    <h3 style={{ marginBottom: '0.15rem' }}>{exp.description}</h3>
                    <p className="muted">
                      Paid by <strong>{exp.paidByName}</strong> ·{' '}
                      <span className="badge">{exp.splitType}</span>
                    </p>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '1.15rem', fontWeight: 700 }}>₹{exp.amount}</div>
                  </div>
                </div>
                <div className="muted" style={{ marginTop: '0.5rem', fontSize: '0.82rem' }}>
                  Split:{' '}
                  {exp.splits?.map((s) => `${s.userName}: ₹${s.amount}`).join(' · ')}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'balances' && (
        <div>
          <div className="card">
            <h3>Suggested Settlements (Minimum Transactions)</h3>
            {balances.simplifiedDebts?.length === 0 ? (
              <p className="muted">Everyone is all settled up! 🎉</p>
            ) : (
              balances.simplifiedDebts?.map((d, idx) => (
                <div
                  key={idx}
                  className="row-between"
                  style={{
                    padding: '0.65rem 0',
                    borderBottom:
                      idx < balances.simplifiedDebts.length - 1
                        ? '1px solid var(--border)'
                        : 'none',
                  }}
                >
                  <div>
                    <strong>{d.fromUserName}</strong> owes <strong>{d.toUserName}</strong>{' '}
                    <span className="negative">₹{d.amount}</span>
                  </div>
                  <button
                    className="btn btn-sm"
                    onClick={() => handleSettleDebt(d)}
                  >
                    Mark Settled
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="card">
            <h3>Net Member Balances</h3>
            {balances.netBalances?.map((b) => {
              const num = Number(b.netBalance);
              return (
                <div key={b.userId} className="row-between" style={{ padding: '0.4rem 0' }}>
                  <span>{b.userName}</span>
                  <span className={num > 0 ? 'positive' : num < 0 ? 'negative' : 'muted'}>
                    {num > 0
                      ? `gets back ₹${num.toFixed(2)}`
                      : num < 0
                      ? `owes ₹${Math.abs(num).toFixed(2)}`
                      : 'settled (₹0.00)'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'settlements' && (
        <div>
          {settlements.length === 0 ? (
            <div className="card">
              <p className="muted">No settlements recorded yet.</p>
            </div>
          ) : (
            settlements.map((s) => (
              <div key={s.id} className="card row-between">
                <div>
                  <strong>{s.fromUserName}</strong> paid <strong>{s.toUserName}</strong>
                </div>
                <span className="positive">₹{s.amount}</span>
              </div>
            ))
          )}
        </div>
      )}

      {showAddExpense && group && (
        <AddExpenseModal
          group={group}
          currentUser={currentUser}
          onClose={() => setShowAddExpense(false)}
          onCreated={() => {
            setShowAddExpense(false);
            setSuccess('Expense added!');
            loadAll();
          }}
        />
      )}
    </div>
  );
}
