import React, { useEffect, useState } from 'react';
import { api } from '../api';

export default function DashboardPage({ onSelectGroup }) {
  const [groups, setGroups] = useState([]);
  const [groupName, setGroupName] = useState('');
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

  const loadGroups = async () => {
    setLoading(true);
    try {
      const data = await api.listGroups();
      setGroups(data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGroups();
  }, []);

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    if (!groupName.trim()) return;
    setError('');
    setCreating(true);
    try {
      const created = await api.createGroup(groupName.trim());
      setGroupName('');
      setGroups((prev) => [created, ...prev]);
    } catch (err) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="container">
      <div className="card">
        <h3>Create a New Group</h3>
        {error && <div className="error-banner">{error}</div>}
        <form className="row" onSubmit={handleCreateGroup}>
          <input
            type="text"
            placeholder="e.g. Goa Trip, Hostel Flatmates, Lunch Gang"
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
            required
          />
          <button className="btn" type="submit" disabled={creating} style={{ whiteSpace: 'nowrap' }}>
            {creating ? 'Creating...' : '+ Create Group'}
          </button>
        </form>
      </div>

      <h2 style={{ marginTop: '1.4rem' }}>Your Groups</h2>
      {loading ? (
        <p className="muted">Loading groups...</p>
      ) : groups.length === 0 ? (
        <div className="card">
          <p className="muted">No groups yet. Create one above to start splitting expenses!</p>
        </div>
      ) : (
        groups.map((g) => (
          <div
            key={g.id}
            className="card group-card row-between"
            onClick={() => onSelectGroup(g.id)}
          >
            <div>
              <h3 style={{ marginBottom: '0.2rem' }}>{g.name}</h3>
              <p className="muted">
                Members: {g.members?.map((m) => m.name).join(', ') || 'Only you'}
              </p>
            </div>
            <span className="badge">{g.members?.length || 1} members →</span>
          </div>
        ))
      )}
    </div>
  );
}
