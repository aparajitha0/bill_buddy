const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080';

async function request(path, options = {}) {
  const token = localStorage.getItem('chukta_token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (res.status === 204) return null;

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { message: text };
  }

  if (!res.ok) {
    const msg =
      data?.message ||
      data?.error ||
      (typeof data === 'string' ? data : null) ||
      `Request failed (${res.status})`;
    throw new Error(msg);
  }

  return data;
}

export const api = {
  // Auth
  register: (body) => request('/api/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  login: (body) => request('/api/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  me: () => request('/api/users/me'),

  // Groups
  listGroups: () => request('/api/groups'),
  createGroup: (name) => request('/api/groups', { method: 'POST', body: JSON.stringify({ name }) }),
  getGroup: (groupId) => request(`/api/groups/${groupId}`),
  addMember: (groupId, email) =>
    request(`/api/groups/${groupId}/members`, { method: 'POST', body: JSON.stringify({ email }) }),

  // Expenses
  listExpenses: (groupId) => request(`/api/groups/${groupId}/expenses`),
  createExpense: (groupId, body) =>
    request(`/api/groups/${groupId}/expenses`, { method: 'POST', body: JSON.stringify(body) }),

  // Balances & Settlements
  getBalances: (groupId) => request(`/api/groups/${groupId}/balances`),
  listSettlements: (groupId) => request(`/api/groups/${groupId}/settlements`),
  createSettlement: (groupId, body) =>
    request(`/api/groups/${groupId}/settlements`, { method: 'POST', body: JSON.stringify(body) }),
};
