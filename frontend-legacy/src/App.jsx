import React, { useEffect, useState } from 'react';
import { api } from './api';
import AuthPage from './components/AuthPage';
import DashboardPage from './components/DashboardPage';
import GroupDetailPage from './components/GroupDetailPage';

export default function App() {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [selectedGroupId, setSelectedGroupId] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('chukta_token');
    if (!token) {
      setCheckingAuth(false);
      return;
    }
    api
      .me()
      .then((u) => setUser(u))
      .catch(() => localStorage.removeItem('chukta_token'))
      .finally(() => setCheckingAuth(false));
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('chukta_token');
    setUser(null);
    setSelectedGroupId(null);
  };

  if (checkingAuth) {
    return <div className="container"><p className="muted">Loading Chukta...</p></div>;
  }

  if (!user) {
    return <AuthPage onAuthSuccess={(u) => setUser(u)} />;
  }

  return (
    <div>
      <nav className="navbar">
        <span className="brand" onClick={() => setSelectedGroupId(null)}>
          Chukta
        </span>
        <div className="nav-right">
          <span className="muted">Hi, {user.name}</span>
          <button className="btn btn-outline btn-sm" onClick={handleLogout}>
            Log Out
          </button>
        </div>
      </nav>

      {selectedGroupId ? (
        <GroupDetailPage
          groupId={selectedGroupId}
          currentUser={user}
          onBack={() => setSelectedGroupId(null)}
        />
      ) : (
        <DashboardPage onSelectGroup={(id) => setSelectedGroupId(id)} />
      )}
    </div>
  );
}
