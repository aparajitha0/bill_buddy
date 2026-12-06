import React, { useState } from 'react';
import { api } from '../api';

export default function AddExpenseModal({ group, currentUser, onClose, onCreated }) {
  const members = group.members || [];
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [paidByUserId, setPaidByUserId] = useState(currentUser?.id || members[0]?.id || '');
  const [splitType, setSplitType] = useState('EQUAL');

  // Track selected members for EQUAL, and custom values for EXACT / PERCENT
  const [selectedIds, setSelectedIds] = useState(members.map((m) => m.id));
  const [customValues, setCustomValues] = useState({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const toggleMember = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const numAmount = parseFloat(amount);
    if (!numAmount || numAmount <= 0) {
      setError('Enter a valid amount greater than 0.');
      return;
    }

    let splits = [];
    if (splitType === 'EQUAL') {
      if (selectedIds.length === 0) {
        setError('Select at least one member to split with.');
        return;
      }
      splits = selectedIds.map((userId) => ({ userId, value: null }));
    } else {
      splits = members
        .map((m) => ({
          userId: m.id,
          value: parseFloat(customValues[m.id] || '0'),
        }))
        .filter((s) => s.value > 0);

      if (splits.length === 0) {
        setError('Enter values for at least one member.');
        return;
      }
    }

    setSaving(true);
    try {
      await api.createExpense(group.id, {
        description: description.trim(),
        amount: numAmount,
        paidByUserId: Number(paidByUserId),
        splitType,
        splits,
      });
      onCreated();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="row-between" style={{ marginBottom: '0.8rem' }}>
          <h2>Add Expense</h2>
          <button className="btn btn-outline btn-sm" onClick={onClose}>✕</button>
        </div>

        {error && <div className="error-banner">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Description</label>
            <input
              type="text"
              placeholder="e.g. Dinner at Meghana Foods"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label>Total Amount (₹)</label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label>Paid By</label>
            <select
              value={paidByUserId}
              onChange={(e) => setPaidByUserId(e.target.value)}
            >
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} {m.id === currentUser?.id ? '(You)' : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Split Type</label>
            <select value={splitType} onChange={(e) => setSplitType(e.target.value)}>
              <option value="EQUAL">Equally (=)</option>
              <option value="EXACT">Exact Amounts (₹)</option>
              <option value="PERCENT">Percentages (%)</option>
            </select>
          </div>

          <div className="form-group">
            <label>
              {splitType === 'EQUAL'
                ? 'Split Between'
                : splitType === 'EXACT'
                ? 'Enter Exact Amount per Person (₹)'
                : 'Enter Percentage per Person (%)'}
            </label>

            {members.map((m) => (
              <div key={m.id} className="split-row">
                {splitType === 'EQUAL' ? (
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 400 }}>
                    <input
                      type="checkbox"
                      style={{ width: 'auto' }}
                      checked={selectedIds.includes(m.id)}
                      onChange={() => toggleMember(m.id)}
                    />
                    {m.name}
                  </label>
                ) : (
                  <>
                    <span>{m.name}</span>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder={splitType === 'PERCENT' ? '0 %' : '0.00'}
                      value={customValues[m.id] || ''}
                      onChange={(e) =>
                        setCustomValues((prev) => ({ ...prev, [m.id]: e.target.value }))
                      }
                    />
                  </>
                )}
              </div>
            ))}
          </div>

          <div className="row" style={{ justifyContent: 'flex-end', marginTop: '1rem' }}>
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn" disabled={saving}>
              {saving ? 'Saving...' : 'Save Expense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
