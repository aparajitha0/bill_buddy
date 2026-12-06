import type {
  AuthResponse,
  BalancesResponse,
  CreateExpenseRequest,
  CreateSettlementRequest,
  Expense,
  Group,
  LoginRequest,
  RegisterRequest,
  Settlement,
  User,
} from '../types/api';

const RAW_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080';
export const API_BASE_URL = RAW_BASE_URL.replace(/\/+$/, '');
export const TOKEN_STORAGE_KEY = 'billbuddy_token';

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string): void {
  try {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function clearStoredToken(): void {
  try {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }
}

async function parseErrorMessage(response: Response): Promise<string> {
  const fallback = `Request failed (${response.status})`;
  try {
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const data = (await response.json()) as Record<string, unknown>;
      if (typeof data.message === 'string' && data.message.trim()) {
        return data.message;
      }
      if (typeof data.error === 'string' && data.error.trim()) {
        return data.error;
      }
      if (typeof data.detail === 'string' && data.detail.trim()) {
        return data.detail;
      }
      if (Array.isArray(data.errors) && data.errors.length > 0) {
        return data.errors
          .map((item) =>
            typeof item === 'string'
              ? item
              : typeof item === 'object' && item !== null && 'message' in item
                ? String((item as { message: unknown }).message)
                : JSON.stringify(item),
          )
          .join('. ');
      }
    } else {
      const text = await response.text();
      if (text.trim()) {
        return text.trim().slice(0, 240);
      }
    }
  } catch {
    return fallback;
  }
  return fallback;
}

async function apiRequest<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
    body?: unknown;
    auth?: boolean;
  } = {},
): Promise<T> {
  const { method = 'GET', body, auth = true } = options;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (auth) {
    const token = getStoredToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(
      `Unable to reach the BillBuddy server at ${API_BASE_URL}. Ensure the backend is running and CORS is enabled.`,
      0,
    );
  }

  if (!response.ok) {
    const message = await parseErrorMessage(response);
    throw new ApiError(message, response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  if (!text) {
    return undefined as T;
  }
  return JSON.parse(text) as T;
}

export const billBuddyApi = {
  // 1. AUTH
  register(payload: RegisterRequest): Promise<AuthResponse> {
    return apiRequest<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: payload,
      auth: false,
    });
  },

  login(payload: LoginRequest): Promise<AuthResponse> {
    return apiRequest<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: payload,
      auth: false,
    });
  },

  getMe(): Promise<User> {
    return apiRequest<User>('/api/users/me', {
      method: 'GET',
      auth: true,
    });
  },

  // 2. GROUPS
  getGroups(): Promise<Group[]> {
    return apiRequest<Group[]>('/api/groups', {
      method: 'GET',
      auth: true,
    });
  },

  createGroup(name: string): Promise<Group> {
    return apiRequest<Group>('/api/groups', {
      method: 'POST',
      body: { name },
      auth: true,
    });
  },

  getGroup(groupId: number): Promise<Group> {
    return apiRequest<Group>(`/api/groups/${groupId}`, {
      method: 'GET',
      auth: true,
    });
  },

  addGroupMember(groupId: number, email: string): Promise<Group> {
    return apiRequest<Group>(`/api/groups/${groupId}/members`, {
      method: 'POST',
      body: { email },
      auth: true,
    });
  },

  // 3. EXPENSES
  getExpenses(groupId: number): Promise<Expense[]> {
    return apiRequest<Expense[]>(`/api/groups/${groupId}/expenses`, {
      method: 'GET',
      auth: true,
    });
  },

  createExpense(groupId: number, payload: CreateExpenseRequest): Promise<Expense> {
    return apiRequest<Expense>(`/api/groups/${groupId}/expenses`, {
      method: 'POST',
      body: payload,
      auth: true,
    });
  },

  // 4. BALANCES & SETTLEMENTS
  getBalances(groupId: number): Promise<BalancesResponse> {
    return apiRequest<BalancesResponse>(`/api/groups/${groupId}/balances`, {
      method: 'GET',
      auth: true,
    });
  },

  getSettlements(groupId: number): Promise<Settlement[]> {
    return apiRequest<Settlement[]>(`/api/groups/${groupId}/settlements`, {
      method: 'GET',
      auth: true,
    });
  },

  createSettlement(
    groupId: number,
    payload: CreateSettlementRequest,
  ): Promise<Settlement> {
    return apiRequest<Settlement>(`/api/groups/${groupId}/settlements`, {
      method: 'POST',
      body: payload,
      auth: true,
    });
  },
};
