export type CurrencyCode = 'USD' | 'KHR';
export type LanguageCode = 'en' | 'km';
export type ThemePreference = 'system' | 'light' | 'dark';

export type AccountType = 'checking' | 'savings' | 'cash' | 'credit' | 'investment';
export type TransactionType = 'income' | 'expense' | 'transfer';
export type TransactionModule =
  | 'fuel'
  | 'daily'
  | 'travel'
  | 'bills'
  | 'shopping'
  | 'salary'
  | 'other_income'
  | 'savings'
  | 'debt'
  | 'general';

export type BudgetScope = 'overall' | 'fuel' | 'daily' | 'category';
export type BillCategory =
  | 'Electricity'
  | 'Water'
  | 'Internet'
  | 'Phone'
  | 'Rent'
  | 'Subscriptions'
  | 'Other';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  currency: CurrencyCode;
  exchangeRate: number; // KHR per 1 USD (e.g. 4050)
  language: LanguageCode;
  theme: ThemePreference;
  salaryAmountMinor: number;
  salaryCurrency: CurrencyCode;
  salaryDay: number;
  autoGenerateSalary: boolean;
  notifyBudgetAlerts: boolean;
  notifyBillReminders: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FinancialAccount {
  id: string;
  ownerId: string;
  name: string;
  type: AccountType;
  balanceMinor: number; // integer USD cents
  khrBalanceMinor: number; // integer KHR riel
  institution: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Transaction {
  id: string;
  ownerId: string;
  accountId: string;
  toAccountId: string;
  type: TransactionType;
  module: TransactionModule;
  category: string;
  subCategory: string;
  amountMinor: number; // integer minor units (cents for USD, riel for KHR)
  currency: CurrencyCode;
  exchangeRateUsed: number; // preserved historical rate at entry time
  date: string; // YYYY-MM-DD (Asia/Phnom_Penh)
  merchant: string;
  note: string;
  paymentMethod: string;
  quantity: number;
  receiptDataUrl: string;
  tripId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MonthlyBudget {
  id: string;
  ownerId: string;
  month: string; // YYYY-MM
  scope: BudgetScope;
  category: string;
  limitMinor: number; // integer minor units in `currency`
  currency: CurrencyCode;
  isUnlimited: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SavingsGoal {
  id: string;
  ownerId: string;
  title: string;
  targetMinor: number;
  currentMinor: number;
  currency: CurrencyCode;
  targetDate: string;
  isEmergencyFund: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Trip {
  id: string;
  ownerId: string;
  title: string;
  destination: string;
  startDate: string;
  endDate: string;
  budgetMinor: number;
  currency: CurrencyCode;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RecurringBill {
  id: string;
  ownerId: string;
  title: string;
  category: BillCategory;
  amountMinor: number;
  currency: CurrencyCode;
  dueDay: number;
  lastPaidMonth: string; // '' or YYYY-MM
  isRecurring: boolean;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DebtRecord {
  id: string;
  ownerId: string;
  direction: 'i_owe' | 'owed_to_me';
  personName: string;
  totalMinor: number;
  paidMinor: number;
  currency: CurrencyCode;
  dueDate: string;
  status: 'unpaid' | 'partial' | 'paid';
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DebtPayment {
  id: string;
  ownerId: string;
  debtId: string;
  amountMinor: number;
  currency: CurrencyCode;
  date: string;
  note: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}
