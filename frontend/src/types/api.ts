export interface User {
  id: number;
  name: string;
  email: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface Group {
  id: number;
  name: string;
  createdBy: number;
  members: User[];
  createdAt: string;
}

export type SplitType = 'EQUAL' | 'EXACT' | 'PERCENT';

export interface ExpenseSplit {
  userId: number;
  userName: string;
  amount: number;
}

export interface Expense {
  id: number;
  description: string;
  amount: number;
  paidById: number;
  paidByName: string;
  splitType: SplitType;
  createdAt: string;
  splits: ExpenseSplit[];
}

export interface CreateExpenseSplitInput {
  userId: number;
  value: number | null;
}

export interface CreateExpenseRequest {
  description: string;
  amount: number;
  paidByUserId: number;
  splitType: SplitType;
  splits: CreateExpenseSplitInput[];
}

export interface NetBalance {
  userId: number;
  userName: string;
  netBalance: number;
}

export interface SimplifiedDebt {
  fromUserId: number;
  fromUserName: string;
  toUserId: number;
  toUserName: string;
  amount: number;
}

export interface BalancesResponse {
  netBalances: NetBalance[];
  simplifiedDebts: SimplifiedDebt[];
}

export interface Settlement {
  id: number;
  fromUserId: number;
  fromUserName: string;
  toUserId: number;
  toUserName: string;
  amount: number;
  createdAt: string;
}

export interface CreateSettlementRequest {
  fromUserId: number;
  toUserId: number;
  amount: number;
}
