import {
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError } from './firebase';
import {
  AccountType,
  BillCategory,
  BudgetScope,
  CurrencyCode,
  DebtRecord,
  FinancialAccount,
  LanguageCode,
  OperationType,
  RecurringBill,
  SavingsGoal,
  ThemePreference,
  Transaction,
  TransactionModule,
  TransactionType,
  UserProfile,
} from '../types/finance';
import { createDocId } from './money';

export async function ensureUserProfile(
  uid: string,
  email: string,
  displayName: string,
  preferredCurrency: CurrencyCode = 'USD',
  preferredLang: LanguageCode = 'km'
): Promise<UserProfile> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }
    const cleanName = (displayName || email.split('@')[0] || 'User').trim().slice(0, 80);
    const cleanEmail = email.trim().slice(0, 254);
    const payload = {
      uid,
      email: cleanEmail,
      displayName: cleanName,
      currency: preferredCurrency,
      exchangeRate: 4050,
      language: preferredLang,
      theme: 'system' as ThemePreference,
      salaryAmountMinor: 0,
      salaryCurrency: preferredCurrency,
      salaryDay: 1,
      autoGenerateSalary: false,
      notifyBudgetAlerts: true,
      notifyBillReminders: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, payload);
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfile(
  uid: string,
  updates: Partial<
    Pick<
      UserProfile,
      | 'displayName'
      | 'currency'
      | 'exchangeRate'
      | 'language'
      | 'theme'
      | 'salaryAmountMinor'
      | 'salaryCurrency'
      | 'salaryDay'
      | 'autoGenerateSalary'
      | 'notifyBudgetAlerts'
      | 'notifyBillReminders'
      | 'email'
    >
  >
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const clean: Record<string, unknown> = { ...updates, updatedAt: serverTimestamp() };
    if (typeof updates.displayName === 'string') {
      clean.displayName = updates.displayName.trim().slice(0, 80);
    }
    if (typeof updates.email === 'string') {
      clean.email = updates.email.trim().slice(0, 254);
    }
    await updateDoc(doc(db, 'users', uid), clean);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveAccount(
  uid: string,
  input: {
    id?: string;
    name: string;
    type: AccountType;
    balanceMinor: number;
    khrBalanceMinor: number;
    institution: string;
  }
): Promise<string> {
  const accountId = input.id || createDocId('acc');
  const path = `users/${uid}/accounts/${accountId}`;
  const ref = doc(db, 'users', uid, 'accounts', accountId);
  try {
    if (input.id) {
      await updateDoc(ref, {
        name: input.name.trim().slice(0, 80),
        type: input.type,
        balanceMinor: Math.round(input.balanceMinor),
        khrBalanceMinor: Math.round(input.khrBalanceMinor),
        institution: input.institution.trim().slice(0, 80),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        name: input.name.trim().slice(0, 80),
        type: input.type,
        balanceMinor: Math.round(input.balanceMinor),
        khrBalanceMinor: Math.round(input.khrBalanceMinor),
        institution: input.institution.trim().slice(0, 80),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return accountId;
  } catch (error) {
    handleFirestoreError(error, input.id ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function removeAccount(uid: string, accountId: string): Promise<void> {
  const path = `users/${uid}/accounts/${accountId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'accounts', accountId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function getAccountDelta(
  type: TransactionType,
  amountMinor: number,
  currency: CurrencyCode,
  subCategory: string
): { usdDelta: number; khrDelta: number } {
  let sign = 0;
  if (type === 'income') sign = 1;
  else if (type === 'expense') sign = -1;
  else if (type === 'transfer') {
    sign = subCategory === 'withdraw' ? 1 : -1;
  }
  const delta = sign * Math.round(amountMinor);
  return currency === 'KHR' ? { usdDelta: 0, khrDelta: delta } : { usdDelta: delta, khrDelta: 0 };
}

export async function saveTransaction(
  uid: string,
  input: {
    id?: string;
    existingTx?: Transaction | null;
    account: FinancialAccount;
    previousAccount?: FinancialAccount | null;
    toAccount?: FinancialAccount | null;
    type: TransactionType;
    module: TransactionModule;
    category: string;
    subCategory?: string;
    amountMinor: number;
    currency: CurrencyCode;
    exchangeRateUsed: number;
    date: string;
    merchant: string;
    note?: string;
    paymentMethod?: string;
    quantity?: number;
    receiptDataUrl?: string;
    tripId?: string;
  }
): Promise<string> {
  const txId = input.id || input.existingTx?.id || createDocId('tx');
  const path = `users/${uid}/transactions/${txId}`;
  const batch = writeBatch(db);
  const txRef = doc(db, 'users', uid, 'transactions', txId);

  const cleanAmount = Math.max(1, Math.round(input.amountMinor));
  const subCat = (input.subCategory || '').trim().slice(0, 80);
  const safeCategory = (input.category.trim() || 'General').slice(0, 60);
  const safeMerchant = (input.merchant.trim() || safeCategory).slice(0, 100);
  const safePaymentMethod = (input.paymentMethod || 'Cash').trim().slice(0, 40) || 'Cash';
  const safeRate = Math.min(100000, Math.max(100, Number(input.exchangeRateUsed) || 4050));
  const accUsd = Math.round(Number(input.account.balanceMinor || 0));
  const accKhr = Math.round(Number(input.account.khrBalanceMinor || 0));
  const newDelta = getAccountDelta(input.type, cleanAmount, input.currency, subCat);

  try {
    if (input.existingTx) {
      const oldDelta = getAccountDelta(
        input.existingTx.type,
        input.existingTx.amountMinor,
        input.existingTx.currency,
        input.existingTx.subCategory
      );
      if (input.previousAccount && input.previousAccount.id !== input.account.id) {
        const prevUsd = Math.round(Number(input.previousAccount.balanceMinor || 0));
        const prevKhr = Math.round(Number(input.previousAccount.khrBalanceMinor || 0));
        batch.update(doc(db, 'users', uid, 'accounts', input.previousAccount.id), {
          balanceMinor: prevUsd - oldDelta.usdDelta,
          khrBalanceMinor: prevKhr - oldDelta.khrDelta,
          updatedAt: serverTimestamp(),
        });
        batch.update(doc(db, 'users', uid, 'accounts', input.account.id), {
          balanceMinor: accUsd + newDelta.usdDelta,
          khrBalanceMinor: accKhr + newDelta.khrDelta,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.update(doc(db, 'users', uid, 'accounts', input.account.id), {
          balanceMinor: accUsd - oldDelta.usdDelta + newDelta.usdDelta,
          khrBalanceMinor: accKhr - oldDelta.khrDelta + newDelta.khrDelta,
          updatedAt: serverTimestamp(),
        });
      }

      batch.update(txRef, {
        accountId: input.account.id,
        toAccountId: input.toAccount?.id || '',
        type: input.type,
        module: input.module,
        category: safeCategory,
        subCategory: subCat,
        amountMinor: cleanAmount,
        currency: input.currency,
        exchangeRateUsed: safeRate,
        date: input.date,
        merchant: safeMerchant,
        note: (input.note || '').trim().slice(0, 400),
        paymentMethod: safePaymentMethod,
        quantity: Math.max(1, Math.round(input.quantity || 1)),
        receiptDataUrl: (input.receiptDataUrl || '').slice(0, 250000),
        tripId: (input.tripId || '').slice(0, 128),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.update(doc(db, 'users', uid, 'accounts', input.account.id), {
        balanceMinor: accUsd + newDelta.usdDelta,
        khrBalanceMinor: accKhr + newDelta.khrDelta,
        updatedAt: serverTimestamp(),
      });

      if (input.type === 'transfer' && input.toAccount && input.toAccount.id !== input.account.id) {
        const toUsd = input.currency === 'USD' ? cleanAmount : 0;
        const toKhr = input.currency === 'KHR' ? cleanAmount : 0;
        const targetUsd = Math.round(Number(input.toAccount.balanceMinor || 0));
        const targetKhr = Math.round(Number(input.toAccount.khrBalanceMinor || 0));
        batch.update(doc(db, 'users', uid, 'accounts', input.toAccount.id), {
          balanceMinor: targetUsd + toUsd,
          khrBalanceMinor: targetKhr + toKhr,
          updatedAt: serverTimestamp(),
        });
      }

      batch.set(txRef, {
        ownerId: uid,
        accountId: input.account.id,
        toAccountId: input.toAccount?.id || '',
        type: input.type,
        module: input.module,
        category: safeCategory,
        subCategory: subCat,
        amountMinor: cleanAmount,
        currency: input.currency,
        exchangeRateUsed: safeRate,
        date: input.date,
        merchant: safeMerchant,
        note: (input.note || '').trim().slice(0, 400),
        paymentMethod: safePaymentMethod,
        quantity: Math.max(1, Math.round(input.quantity || 1)),
        receiptDataUrl: (input.receiptDataUrl || '').slice(0, 250000),
        tripId: (input.tripId || '').slice(0, 128),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return txId;
  } catch (error) {
    handleFirestoreError(error, input.existingTx ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function removeTransaction(
  uid: string,
  tx: Transaction,
  account?: FinancialAccount
): Promise<void> {
  const path = `users/${uid}/transactions/${tx.id}`;
  const batch = writeBatch(db);
  try {
    batch.delete(doc(db, 'users', uid, 'transactions', tx.id));
    if (account) {
      const delta = getAccountDelta(tx.type, tx.amountMinor, tx.currency, tx.subCategory);
      batch.update(doc(db, 'users', uid, 'accounts', account.id), {
        balanceMinor: account.balanceMinor - delta.usdDelta,
        khrBalanceMinor: account.khrBalanceMinor - delta.khrDelta,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Idempotent monthly salary generator: uses deterministic doc ID `sal_${month}`
 * so duplicate recurring salary transactions are mathematically impossible.
 */
export async function ensureMonthlySalaryRecord(
  uid: string,
  input: {
    month: string; // YYYY-MM
    day: number;
    amountMinor: number;
    currency: CurrencyCode;
    exchangeRate: number;
    account: FinancialAccount;
  }
): Promise<boolean> {
  if (input.amountMinor <= 0) return false;
  const txId = `sal_${input.month}`;
  const path = `users/${uid}/transactions/${txId}`;
  const txRef = doc(db, 'users', uid, 'transactions', txId);

  try {
    const existing = await getDoc(txRef);
    if (existing.exists()) {
      return false; // Already generated for this month; prevent duplicate!
    }
    const clampedDay = String(Math.min(28, Math.max(1, input.day))).padStart(2, '0');
    const date = `${input.month}-${clampedDay}`;
    const batch = writeBatch(db);

    batch.set(txRef, {
      ownerId: uid,
      accountId: input.account.id,
      toAccountId: '',
      type: 'income',
      module: 'salary',
      category: 'Monthly Salary',
      subCategory: 'Auto Salary',
      amountMinor: Math.round(input.amountMinor),
      currency: input.currency,
      exchangeRateUsed: input.exchangeRate,
      date,
      merchant: 'Monthly Salary',
      note: `Automated salary for ${input.month}`,
      paymentMethod: input.account.name.slice(0, 40),
      quantity: 1,
      receiptDataUrl: '',
      tripId: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const usdDelta = input.currency === 'USD' ? Math.round(input.amountMinor) : 0;
    const khrDelta = input.currency === 'KHR' ? Math.round(input.amountMinor) : 0;
    batch.update(doc(db, 'users', uid, 'accounts', input.account.id), {
      balanceMinor: input.account.balanceMinor + usdDelta,
      khrBalanceMinor: input.account.khrBalanceMinor + khrDelta,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveMonthlyBudget(
  uid: string,
  input: {
    id?: string;
    month: string;
    scope: BudgetScope;
    category: string;
    limitMinor: number;
    currency: CurrencyCode;
    isUnlimited: boolean;
  }
): Promise<void> {
  const asciiSlug = input.category.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  const hash = Array.from(input.category).reduce((acc, ch) => ((acc * 31 + ch.charCodeAt(0)) >>> 0), 0).toString(36);
  const safeSlug = asciiSlug || `km_${hash}`;
  const budgetId = input.id || `bdg_${input.month}_${input.scope}_${safeSlug}`;
  const path = `users/${uid}/monthly_budgets/${budgetId}`;
  const ref = doc(db, 'users', uid, 'monthly_budgets', budgetId);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        month: input.month,
        scope: input.scope,
        category: input.category.trim().slice(0, 60),
        limitMinor: input.isUnlimited ? 0 : Math.max(0, Math.round(input.limitMinor)),
        currency: input.currency,
        isUnlimited: input.isUnlimited,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        month: input.month,
        scope: input.scope,
        category: input.category.trim().slice(0, 60),
        limitMinor: input.isUnlimited ? 0 : Math.max(0, Math.round(input.limitMinor)),
        currency: input.currency,
        isUnlimited: input.isUnlimited,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeMonthlyBudget(uid: string, budgetId: string): Promise<void> {
  const path = `users/${uid}/monthly_budgets/${budgetId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'monthly_budgets', budgetId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveSavingsGoal(
  uid: string,
  input: {
    id?: string;
    title: string;
    targetMinor: number;
    currentMinor: number;
    currency: CurrencyCode;
    targetDate: string;
    isEmergencyFund: boolean;
  }
): Promise<void> {
  const goalId = input.id || createDocId('gol');
  const path = `users/${uid}/savings_goals/${goalId}`;
  const ref = doc(db, 'users', uid, 'savings_goals', goalId);
  try {
    if (input.id) {
      await updateDoc(ref, {
        title: input.title.trim().slice(0, 80),
        targetMinor: Math.max(1, Math.round(input.targetMinor)),
        currentMinor: Math.max(0, Math.round(input.currentMinor)),
        currency: input.currency,
        targetDate: input.targetDate,
        isEmergencyFund: input.isEmergencyFund,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        title: input.title.trim().slice(0, 80),
        targetMinor: Math.max(1, Math.round(input.targetMinor)),
        currentMinor: Math.max(0, Math.round(input.currentMinor)),
        currency: input.currency,
        targetDate: input.targetDate,
        isEmergencyFund: input.isEmergencyFund,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, input.id ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function transferSavings(
  uid: string,
  input: {
    goal: SavingsGoal;
    account: FinancialAccount;
    action: 'deposit' | 'withdraw';
    amountMinor: number;
    currency: CurrencyCode;
    exchangeRate: number;
    date: string;
    note?: string;
  }
): Promise<void> {
  const txId = createDocId('savtx');
  const path = `users/${uid}/transactions/${txId}`;
  const cleanAmount = Math.max(1, Math.round(input.amountMinor));
  const nextGoalAmount =
    input.action === 'deposit'
      ? input.goal.currentMinor + cleanAmount
      : Math.max(0, input.goal.currentMinor - cleanAmount);

  const delta = getAccountDelta('transfer', cleanAmount, input.currency, input.action);
  const batch = writeBatch(db);
  try {
    batch.update(doc(db, 'users', uid, 'savings_goals', input.goal.id), {
      currentMinor: nextGoalAmount,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'users', uid, 'accounts', input.account.id), {
      balanceMinor: input.account.balanceMinor + delta.usdDelta,
      khrBalanceMinor: input.account.khrBalanceMinor + delta.khrDelta,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', uid, 'transactions', txId), {
      ownerId: uid,
      accountId: input.account.id,
      toAccountId: input.goal.id,
      type: 'transfer',
      module: 'savings',
      category: input.goal.isEmergencyFund ? 'Emergency Fund' : 'Savings Transfer',
      subCategory: input.action,
      amountMinor: cleanAmount,
      currency: input.currency,
      exchangeRateUsed: input.exchangeRate,
      date: input.date,
      merchant: input.goal.title.slice(0, 100),
      note: (input.note || (input.action === 'deposit' ? 'Transfer to savings' : 'Withdraw from savings')).slice(0, 400),
      paymentMethod: input.account.name.slice(0, 40),
      quantity: 1,
      receiptDataUrl: '',
      tripId: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeSavingsGoal(uid: string, goalId: string): Promise<void> {
  const path = `users/${uid}/savings_goals/${goalId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'savings_goals', goalId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveTrip(
  uid: string,
  input: {
    id?: string;
    title: string;
    destination: string;
    startDate: string;
    endDate: string;
    budgetMinor: number;
    currency: CurrencyCode;
    notes: string;
  }
): Promise<string> {
  const tripId = input.id || createDocId('trp');
  const path = `users/${uid}/trips/${tripId}`;
  const ref = doc(db, 'users', uid, 'trips', tripId);
  try {
    if (input.id) {
      await updateDoc(ref, {
        title: input.title.trim().slice(0, 80),
        destination: input.destination.trim().slice(0, 80),
        startDate: input.startDate,
        endDate: input.endDate,
        budgetMinor: Math.max(0, Math.round(input.budgetMinor)),
        currency: input.currency,
        notes: input.notes.trim().slice(0, 300),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        title: input.title.trim().slice(0, 80),
        destination: input.destination.trim().slice(0, 80),
        startDate: input.startDate,
        endDate: input.endDate,
        budgetMinor: Math.max(0, Math.round(input.budgetMinor)),
        currency: input.currency,
        notes: input.notes.trim().slice(0, 300),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return tripId;
  } catch (error) {
    handleFirestoreError(error, input.id ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function removeTrip(uid: string, tripId: string): Promise<void> {
  const path = `users/${uid}/trips/${tripId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'trips', tripId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveBill(
  uid: string,
  input: {
    id?: string;
    title: string;
    category: BillCategory;
    amountMinor: number;
    currency: CurrencyCode;
    dueDay: number;
    isRecurring: boolean;
    notes: string;
    lastPaidMonth?: string;
  }
): Promise<void> {
  const billId = input.id || createDocId('bil');
  const path = `users/${uid}/bills/${billId}`;
  const ref = doc(db, 'users', uid, 'bills', billId);
  try {
    if (input.id) {
      await updateDoc(ref, {
        title: input.title.trim().slice(0, 80),
        category: input.category,
        amountMinor: Math.max(1, Math.round(input.amountMinor)),
        currency: input.currency,
        dueDay: Math.min(31, Math.max(1, Math.round(input.dueDay))),
        lastPaidMonth: input.lastPaidMonth ?? '',
        isRecurring: input.isRecurring,
        notes: input.notes.trim().slice(0, 300),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        title: input.title.trim().slice(0, 80),
        category: input.category,
        amountMinor: Math.max(1, Math.round(input.amountMinor)),
        currency: input.currency,
        dueDay: Math.min(31, Math.max(1, Math.round(input.dueDay))),
        lastPaidMonth: '',
        isRecurring: input.isRecurring,
        notes: input.notes.trim().slice(0, 300),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, input.id ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function markBillPaid(
  uid: string,
  bill: RecurringBill,
  account: FinancialAccount,
  month: string,
  date: string,
  exchangeRate: number
): Promise<void> {
  const txId = `bill_${bill.id}_${month}`;
  const path = `users/${uid}/bills/${bill.id}`;
  const batch = writeBatch(db);
  try {
    batch.update(doc(db, 'users', uid, 'bills', bill.id), {
      lastPaidMonth: month,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', uid, 'transactions', txId), {
      ownerId: uid,
      accountId: account.id,
      toAccountId: '',
      type: 'expense',
      module: 'bills',
      category: bill.category,
      subCategory: 'Recurring Bill',
      amountMinor: bill.amountMinor,
      currency: bill.currency,
      exchangeRateUsed: exchangeRate,
      date,
      merchant: bill.title,
      note: `Bill payment for ${month}`,
      paymentMethod: account.name.slice(0, 40),
      quantity: 1,
      receiptDataUrl: '',
      tripId: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const usdDelta = bill.currency === 'USD' ? -bill.amountMinor : 0;
    const khrDelta = bill.currency === 'KHR' ? -bill.amountMinor : 0;
    batch.update(doc(db, 'users', uid, 'accounts', account.id), {
      balanceMinor: account.balanceMinor + usdDelta,
      khrBalanceMinor: account.khrBalanceMinor + khrDelta,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeBill(uid: string, billId: string): Promise<void> {
  const path = `users/${uid}/bills/${billId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'bills', billId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveDebt(
  uid: string,
  input: {
    id?: string;
    direction: 'i_owe' | 'owed_to_me';
    personName: string;
    totalMinor: number;
    paidMinor?: number;
    currency: CurrencyCode;
    dueDate: string;
    notes: string;
  }
): Promise<void> {
  const debtId = input.id || createDocId('dbt');
  const path = `users/${uid}/debts/${debtId}`;
  const ref = doc(db, 'users', uid, 'debts', debtId);
  const total = Math.max(1, Math.round(input.totalMinor));
  const paid = Math.min(total, Math.max(0, Math.round(input.paidMinor || 0)));
  const status = paid >= total ? 'paid' : paid > 0 ? 'partial' : 'unpaid';
  try {
    if (input.id) {
      await updateDoc(ref, {
        direction: input.direction,
        personName: input.personName.trim().slice(0, 80),
        totalMinor: total,
        paidMinor: paid,
        currency: input.currency,
        dueDate: input.dueDate,
        status,
        notes: input.notes.trim().slice(0, 300),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        direction: input.direction,
        personName: input.personName.trim().slice(0, 80),
        totalMinor: total,
        paidMinor: paid,
        currency: input.currency,
        dueDate: input.dueDate,
        status,
        notes: input.notes.trim().slice(0, 300),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, input.id ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function recordDebtPayment(
  uid: string,
  debt: DebtRecord,
  amountMinor: number,
  date: string,
  note: string
): Promise<void> {
  const remaining = Math.max(0, debt.totalMinor - debt.paidMinor);
  const cleanPay = Math.min(remaining, Math.max(1, Math.round(amountMinor)));
  if (cleanPay <= 0) return;

  const nextPaid = debt.paidMinor + cleanPay;
  const nextStatus = nextPaid >= debt.totalMinor ? 'paid' : 'partial';
  const paymentId = createDocId('dpay');
  const path = `users/${uid}/debts/${debt.id}`;

  const batch = writeBatch(db);
  try {
    batch.update(doc(db, 'users', uid, 'debts', debt.id), {
      paidMinor: nextPaid,
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', uid, 'debts', debt.id, 'payments', paymentId), {
      ownerId: uid,
      debtId: debt.id,
      amountMinor: cleanPay,
      currency: debt.currency,
      date,
      note: note.trim().slice(0, 200),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeDebt(uid: string, debtId: string): Promise<void> {
  const path = `users/${uid}/debts/${debtId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'debts', debtId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
