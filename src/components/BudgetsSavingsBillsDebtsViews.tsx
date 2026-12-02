import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownUp,
  CheckCircle2,
  HandCoins,
  Pencil,
  PiggyBank,
  Plus,
  Receipt,
  Trash2,
} from 'lucide-react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db, handleFirestoreError } from '../lib/firebase';
import {
  BILL_CATEGORIES,
  convertMinor,
  DAILY_CATEGORIES,
  formatMinorMoney,
  formatMonthLabel,
  fromMinorUnits,
  getPhnomPenhDayOfMonth,
  getPhnomPenhTodayISO,
  toMinorUnits,
} from '../lib/money';
import { kmLabel } from '../lib/i18n';
import {
  BillCategory,
  BudgetScope,
  CurrencyCode,
  DebtPayment,
  DebtRecord,
  FinancialAccount,
  MonthlyBudget,
  OperationType,
  RecurringBill,
  SavingsGoal,
  Transaction,
} from '../types/finance';

/* ----------------------------- 1. BUDGETS VIEW ----------------------------- */

interface BudgetsViewProps {
  budgets: MonthlyBudget[];
  transactions: Transaction[];
  selectedMonth: string;
  displayCurrency: CurrencyCode;
  onSaveBudget: (payload: {
    id?: string;
    month: string;
    scope: BudgetScope;
    category: string;
    limitMinor: number;
    currency: CurrencyCode;
    isUnlimited: boolean;
  }) => Promise<void>;
  onDeleteBudget: (budgetId: string) => Promise<void>;
}

export const BudgetsView: React.FC<BudgetsViewProps> = ({
  budgets,
  transactions,
  selectedMonth,
  displayCurrency,
  onSaveBudget,
  onDeleteBudget,
}) => {
  const [scope, setScope] = useState<BudgetScope>('overall');
  const [category, setCategory] = useState('Overall Monthly Budget');
  const [limitStr, setLimitStr] = useState('500');
  const [currency, setCurrency] = useState<CurrencyCode>(displayCurrency);
  const [isUnlimited, setIsUnlimited] = useState(false);
  const [saving, setSaving] = useState(false);

  const monthBudgets = useMemo(
    () => budgets.filter((b) => b.month === selectedMonth),
    [budgets, selectedMonth]
  );

  const handleScopeChange = (next: BudgetScope) => {
    setScope(next);
    if (next === 'overall') setCategory('Overall Monthly Budget');
    else if (next === 'fuel') setCategory('Fuel');
    else if (next === 'daily') setCategory('Daily Expenses');
    else setCategory(DAILY_CATEGORIES[0]);
  };

  const budgetRows = useMemo(() => {
    return monthBudgets.map((b) => {
      let spentMinor = 0;
      for (const tx of transactions) {
        if (tx.type !== 'expense' || !tx.date.startsWith(selectedMonth)) continue;
        const val = convertMinor(tx.amountMinor, tx.currency, b.currency, tx.exchangeRateUsed);
        if (b.scope === 'overall') spentMinor += val;
        else if (b.scope === 'fuel' && tx.module === 'fuel') spentMinor += val;
        else if (b.scope === 'daily' && (tx.module === 'daily' || tx.module === 'shopping')) {
          spentMinor += val;
        } else if (b.scope === 'category' && tx.category === b.category) spentMinor += val;
      }
      const pct =
        !b.isUnlimited && b.limitMinor > 0 ? Math.round((spentMinor / b.limitMinor) * 100) : 0;
      return { ...b, spentMinor, pct };
    });
  }, [monthBudgets, transactions, selectedMonth]);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131C31]">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          ថវិកាប្រចាំខែ និងការជូនដំណឹង ({formatMonthLabel(selectedMonth)})
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          កំណត់ថវិកាសរុប ថវិកាសាំង ថវិកាប្រចាំថ្ងៃ ឬតាមប្រភេទ (មានជម្រើសគ្មានដែនកំណត់ Unlimited)។
        </p>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setSaving(true);
            try {
              await onSaveBudget({
                month: selectedMonth,
                scope,
                category: category.trim(),
                limitMinor: isUnlimited ? 0 : toMinorUnits(limitStr || '0', currency),
                currency,
                isUnlimited,
              });
            } finally {
              setSaving(false);
            }
          }}
          className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5"
        >
          <div>
            <label className="block text-xs text-slate-500">វិសាលភាពថវិកា</label>
            <select
              value={scope}
              onChange={(e) => handleScopeChange(e.target.value as BudgetScope)}
              className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
            >
              <option value="overall">ថវិកាសរុបប្រចាំខែ</option>
              <option value="fuel">ថវិកាថ្លៃសាំង</option>
              <option value="daily">ថវិកាចំណាយប្រចាំថ្ងៃ</option>
              <option value="category">តាមប្រភេទជាក់លាក់</option>
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-500">ប្រភេទ / ចំណងជើង</label>
            {scope === 'category' ? (
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
              >
                {[...DAILY_CATEGORIES, ...BILL_CATEGORIES].map((c) => (
                  <option key={c} value={c}>
                    {kmLabel(c)}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                required
                value={kmLabel(category)}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
              />
            )}
          </div>

          <div>
            <label className="block text-xs text-slate-500">ចំនួនទឹកប្រាក់កំណត់</label>
            <input
              type="number"
              min="1"
              step={currency === 'KHR' ? '1' : '0.01'}
              disabled={isUnlimited}
              required={!isUnlimited}
              value={limitStr}
              onChange={(e) => setLimitStr(e.target.value)}
              className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 font-mono text-sm disabled:opacity-50 dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-500">រូបិយប័ណ្ណ និងទម្រង់</label>
            <div className="mt-1 flex items-center gap-2">
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-2.5 text-sm dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
              >
                <option value="USD">USD</option>
                <option value="KHR">KHR</option>
              </select>
              <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isUnlimited}
                  onChange={(e) => setIsUnlimited(e.target.checked)}
                />
                <span>គ្មានដែនកំណត់</span>
              </label>
            </div>
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={saving}
              className="min-h-[42px] w-full rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800 dark:bg-amber-400 dark:text-slate-950 cursor-pointer"
            >
              {saving ? 'កំពុងរក្សាទុក...' : 'រក្សាទុកថវិកា'}
            </button>
          </div>
        </form>
      </div>

      {budgetRows.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-[#131C31] dark:text-slate-400">
          មិនទាន់មានថវិកាកំណត់សម្រាប់ {formatMonthLabel(selectedMonth)} ទេ។
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {budgetRows.map((b) => {
            const remaining = b.limitMinor - b.spentMinor;
            return (
              <div
                key={b.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131C31]"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      {kmLabel(b.scope)}
                    </p>
                    <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                      {kmLabel(b.category)}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => void onDeleteBudget(b.id)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer"
                    aria-label="លុបថវិកា"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-4 flex items-baseline justify-between font-mono text-sm">
                  <span className="font-bold tabular-nums text-slate-900 dark:text-white">
                    បានចំណាយ {formatMinorMoney(b.spentMinor, b.currency)}
                  </span>
                  <span className="tabular-nums text-slate-500 dark:text-slate-400">
                    {b.isUnlimited
                      ? 'គ្មានដែនកំណត់'
                      : `កំណត់៖ ${formatMinorMoney(b.limitMinor, b.currency)}`}
                  </span>
                </div>

                <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className={`h-full rounded-full ${
                      b.isUnlimited
                        ? 'bg-teal-600'
                        : b.pct >= 100
                          ? 'bg-rose-600'
                          : b.pct >= 80
                            ? 'bg-amber-500'
                            : 'bg-emerald-500'
                    }`}
                    style={{
                      width: b.isUnlimited ? '30%' : `${Math.min(100, Math.max(4, b.pct))}%`,
                    }}
                  />
                </div>

                <div className="mt-2 flex items-center justify-between text-xs">
                  <span
                    className={
                      !b.isUnlimited && b.pct >= 100
                        ? 'font-semibold text-rose-600 dark:text-rose-400'
                        : !b.isUnlimited && b.pct >= 80
                          ? 'font-semibold text-amber-600 dark:text-amber-400'
                          : 'text-slate-500 dark:text-slate-400'
                    }
                  >
                    {b.isUnlimited
                      ? 'មិនកំណត់ចំនួនអតិបរមា'
                      : b.pct >= 100
                        ? `១០០%+ លើសកំណត់ (${b.pct}%)`
                        : b.pct >= 90
                          ? `៩០%+ ជិតអស់ថវិកា (${b.pct}%)`
                          : b.pct >= 80
                            ? `៨០%+ ការព្រមាន (${b.pct}%)`
                            : `ប្រើអស់ ${b.pct}%`}
                  </span>
                  {!b.isUnlimited && (
                    <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                      នៅសល់៖ {formatMinorMoney(remaining, b.currency)}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* ----------------------------- 2. SAVINGS & EMERGENCY FUND ----------------------------- */

interface SavingsViewProps {
  goals: SavingsGoal[];
  accounts: FinancialAccount[];
  transactions: Transaction[];
  displayCurrency: CurrencyCode;
  exchangeRate: number;
  onSaveGoal: (payload: {
    id?: string;
    title: string;
    targetMinor: number;
    currentMinor: number;
    currency: CurrencyCode;
    targetDate: string;
    isEmergencyFund: boolean;
  }) => Promise<void>;
  onDeleteGoal: (goalId: string) => Promise<void>;
  onTransferSavings: (payload: {
    goal: SavingsGoal;
    account: FinancialAccount;
    action: 'deposit' | 'withdraw';
    amountMinor: number;
    currency: CurrencyCode;
    date: string;
    note: string;
  }) => Promise<void>;
}

export const SavingsView: React.FC<SavingsViewProps> = ({
  goals,
  accounts,
  transactions,
  displayCurrency,
  exchangeRate,
  onSaveGoal,
  onDeleteGoal,
  onTransferSavings,
}) => {
  const [showGoalForm, setShowGoalForm] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [title, setTitle] = useState('');
  const [targetStr, setTargetStr] = useState('1000');
  const [currency, setCurrency] = useState<CurrencyCode>(displayCurrency);
  const [targetDate, setTargetDate] = useState('');
  const [isEmergencyFund, setIsEmergencyFund] = useState(false);

  const [transferGoal, setTransferGoal] = useState<SavingsGoal | null>(null);
  const [transferAction, setTransferAction] = useState<'deposit' | 'withdraw'>('deposit');
  const [transferAccountId, setTransferAccountId] = useState(accounts[0]?.id || '');
  const [transferAmountStr, setTransferAmountStr] = useState('');
  const [transferNote, setTransferNote] = useState('');

  const savingsHistory = useMemo(
    () => transactions.filter((tx) => tx.module === 'savings'),
    [transactions]
  );

  const totalSavedMinor = useMemo(
    () =>
      goals.reduce(
        (sum, g) => sum + convertMinor(g.currentMinor, g.currency, displayCurrency, exchangeRate),
        0
      ),
    [goals, displayCurrency, exchangeRate]
  );

  const emergencySavedMinor = useMemo(
    () =>
      goals
        .filter((g) => g.isEmergencyFund)
        .reduce(
          (sum, g) => sum + convertMinor(g.currentMinor, g.currency, displayCurrency, exchangeRate),
          0
        ),
    [goals, displayCurrency, exchangeRate]
  );

  const openNewGoal = (emergency: boolean) => {
    setEditingGoal(null);
    setTitle(emergency ? 'ប្រាក់បម្រុងបន្ទាន់' : '');
    setTargetStr('1000');
    setCurrency(displayCurrency);
    setTargetDate('');
    setIsEmergencyFund(emergency);
    setShowGoalForm(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-[#131C31]">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            ប្រាក់សន្សំ និងប្រាក់បម្រុងបន្ទាន់
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            ការដាក់ ឬដកប្រាក់សន្សំត្រូវបានកត់ត្រាជាការផ្ទេរប្រាក់រវាងគណនី ដោយមិនរាប់ស្ទួនជាចំណូល ឬចំណាយឡើយ។
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => openNewGoal(true)}
            className="min-h-[42px] rounded-xl border border-slate-200 px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 cursor-pointer"
          >
            + ប្រាក់បម្រុងបន្ទាន់
          </button>
          <button
            type="button"
            onClick={() => openNewGoal(false)}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800 dark:bg-amber-400 dark:text-slate-950 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>គោលដៅសន្សំថ្មី</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131C31]">
          <p className="text-xs text-slate-500 dark:text-slate-400">ប្រាក់សន្សំសរុប</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-teal-700 dark:text-teal-400">
            {formatMinorMoney(totalSavedMinor, displayCurrency)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131C31]">
          <p className="text-xs text-slate-500 dark:text-slate-400">ប្រាក់បម្រុងបន្ទាន់សរុប</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-amber-600 dark:text-amber-300">
            {formatMinorMoney(emergencySavedMinor, displayCurrency)}
          </p>
        </div>
      </div>

      {showGoalForm && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await onSaveGoal({
              id: editingGoal?.id,
              title: title.trim(),
              targetMinor: toMinorUnits(targetStr || '1', currency),
              currentMinor: editingGoal?.currentMinor || 0,
              currency,
              targetDate,
              isEmergencyFund,
            });
            setShowGoalForm(false);
          }}
          className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131C31]"
        >
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            {editingGoal ? 'កែប្រែគោលដៅសន្សំ' : 'បង្កើតគោលដៅសន្សំ'}
          </h3>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-xs text-slate-500">ឈ្មោះគោលដៅ</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="ទិញផ្ទះ / ប្រាក់បម្រុងបន្ទាន់"
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500">ចំនួនគោលដៅ</label>
              <input
                type="number"
                min="1"
                step={currency === 'KHR' ? '1' : '0.01'}
                required
                value={targetStr}
                onChange={(e) => setTargetStr(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 font-mono text-sm dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500">រូបិយប័ណ្ណ</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
              >
                <option value="USD">ដុល្លារ ($)</option>
                <option value="KHR">រៀល (៛)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-500">កាលបរិច្ឆេទគោលដៅ (ស្រេចចិត្ត)</label>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 font-mono text-sm dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
              />
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={isEmergencyFund}
                onChange={(e) => setIsEmergencyFund(e.target.checked)}
              />
              <span>កំណត់ជាប្រាក់បម្រុងបន្ទាន់</span>
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowGoalForm(false)}
                className="min-h-[40px] rounded-xl border border-slate-200 px-4 text-xs text-slate-600 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
              >
                បោះបង់
              </button>
              <button
                type="submit"
                className="min-h-[40px] rounded-xl bg-teal-700 px-5 text-xs font-semibold text-white hover:bg-teal-800 dark:bg-amber-400 dark:text-slate-950 cursor-pointer"
              >
                រក្សាទុកគោលដៅ
              </button>
            </div>
          </div>
        </form>
      )}

      {transferGoal && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const acc = accounts.find((a) => a.id === transferAccountId) || accounts[0];
            if (!acc) return;
            const minor = toMinorUnits(transferAmountStr || '0', transferGoal.currency);
            if (minor <= 0) return;
            await onTransferSavings({
              goal: transferGoal,
              account: acc,
              action: transferAction,
              amountMinor: minor,
              currency: transferGoal.currency,
              date: getPhnomPenhTodayISO(),
              note: transferNote,
            });
            setTransferGoal(null);
            setTransferAmountStr('');
            setTransferNote('');
          }}
          className="rounded-2xl border border-teal-300 bg-teal-50/50 p-6 dark:border-amber-500/40 dark:bg-[#131C31]"
        >
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            {transferAction === 'deposit' ? 'ដាក់ប្រាក់សន្សំចូល៖' : 'ដកប្រាក់សន្សំពី៖'}{' '}
            {transferGoal.title}
          </h3>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs text-slate-500">គណនី</label>
              <select
                value={transferAccountId || accounts[0]?.id || ''}
                onChange={(e) => setTransferAccountId(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
              >
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-500">
                ចំនួនទឹកប្រាក់ ({transferGoal.currency})
              </label>
              <input
                type="number"
                required
                min={transferGoal.currency === 'KHR' ? '1' : '0.01'}
                step={transferGoal.currency === 'KHR' ? '1' : '0.01'}
                value={transferAmountStr}
                onChange={(e) => setTransferAmountStr(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 font-mono text-sm dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500">កំណត់ចំណាំ (ស្រេចចិត្ត)</label>
              <input
                type="text"
                value={transferNote}
                onChange={(e) => setTransferNote(e.target.value)}
                placeholder="សន្សំប្រចាំខែ..."
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
              />
            </div>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setTransferGoal(null)}
              className="min-h-[40px] rounded-xl border border-slate-200 px-4 text-xs text-slate-600 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
            >
              បោះបង់
            </button>
            <button
              type="submit"
              disabled={accounts.length === 0}
              className="min-h-[40px] rounded-xl bg-teal-700 px-5 text-xs font-semibold text-white hover:bg-teal-800 dark:bg-amber-400 dark:text-slate-950 cursor-pointer"
            >
              បញ្ជាក់ការ{transferAction === 'deposit' ? 'ដាក់ប្រាក់' : 'ដកប្រាក់'}
            </button>
          </div>
        </form>
      )}

      {goals.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-[#131C31] dark:text-slate-400">
          <PiggyBank className="mx-auto mb-2 h-6 w-6 opacity-50" />
          មិនទាន់មានគោលដៅប្រាក់សន្សំ ឬប្រាក់បម្រុងបន្ទាន់នៅឡើយទេ។
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {goals.map((g) => {
            const pct = g.targetMinor > 0 ? Math.round((g.currentMinor / g.targetMinor) * 100) : 0;
            return (
              <div
                key={g.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131C31]"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      {g.isEmergencyFund ? 'ប្រាក់បម្រុងបន្ទាន់' : 'គោលដៅសន្សំ'}
                    </p>
                    <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                      {g.title}
                    </h3>
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingGoal(g);
                        setTitle(g.title);
                        setTargetStr(String(fromMinorUnits(g.targetMinor, g.currency)));
                        setCurrency(g.currency);
                        setTargetDate(g.targetDate);
                        setIsEmergencyFund(g.isEmergencyFund);
                        setShowGoalForm(true);
                      }}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      aria-label="កែប្រែគោលដៅ"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDeleteGoal(g.id)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer"
                      aria-label="លុបគោលដៅ"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 flex items-baseline justify-between font-mono text-sm">
                  <span className="font-bold tabular-nums text-teal-700 dark:text-amber-300">
                    {formatMinorMoney(g.currentMinor, g.currency)}
                  </span>
                  <span className="tabular-nums text-slate-500">
                    គោលដៅ {formatMinorMoney(g.targetMinor, g.currency)} ({pct}%)
                  </span>
                </div>

                <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-teal-600 dark:bg-amber-400"
                    style={{ width: `${Math.min(100, Math.max(3, pct))}%` }}
                  />
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-slate-500">
                    {g.targetDate ? `ថ្ងៃកំណត់៖ ${g.targetDate}` : 'ពេលវេលាបត់បែន'}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setTransferGoal(g);
                        setTransferAction('deposit');
                        setTransferAccountId(accounts[0]?.id || '');
                      }}
                      className="min-h-[34px] rounded-lg bg-teal-700 px-3 text-xs font-semibold text-white hover:bg-teal-800 dark:bg-amber-400 dark:text-slate-950 cursor-pointer"
                    >
                      + ដាក់ប្រាក់
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTransferGoal(g);
                        setTransferAction('withdraw');
                        setTransferAccountId(accounts[0]?.id || '');
                      }}
                      className="min-h-[34px] rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      ដកប្រាក់
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#131C31]">
        <div className="border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            ប្រវត្តិផ្ទេរប្រាក់សន្សំ
          </h3>
        </div>
        {savingsHistory.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            មិនទាន់មានប្រវត្តិផ្ទេរប្រាក់សន្សំទេ។
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {savingsHistory.map((tx) => (
              <div key={tx.id} className="flex items-center justify-between gap-4 px-6 py-3.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                    {tx.merchant} ({tx.subCategory === 'withdraw' ? 'ដកប្រាក់' : 'ដាក់ប្រាក់'})
                  </p>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                    {tx.date} · {kmLabel(tx.paymentMethod)} {tx.note ? `· ${tx.note}` : ''}
                  </p>
                </div>
                <span className="font-mono text-sm font-semibold tabular-nums text-blue-600 dark:text-blue-400">
                  <ArrowDownUp className="mr-1 inline h-3.5 w-3.5" />
                  {formatMinorMoney(tx.amountMinor, tx.currency)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

/* ----------------------------- 3. BILLS & UTILITIES ----------------------------- */

interface BillsViewProps {
  bills: RecurringBill[];
  accounts: FinancialAccount[];
  transactions: Transaction[];
  selectedMonth: string;
  displayCurrency: CurrencyCode;
  onSaveBill: (payload: {
    id?: string;
    title: string;
    category: BillCategory;
    amountMinor: number;
    currency: CurrencyCode;
    dueDay: number;
    isRecurring: boolean;
    notes: string;
    lastPaidMonth?: string;
  }) => Promise<void>;
  onMarkPaid: (bill: RecurringBill, account: FinancialAccount) => Promise<void>;
  onDeleteBill: (billId: string) => Promise<void>;
}

export const BillsView: React.FC<BillsViewProps> = ({
  bills,
  accounts,
  transactions,
  selectedMonth,
  displayCurrency,
  onSaveBill,
  onMarkPaid,
  onDeleteBill,
}) => {
  const [showForm, setShowForm] = useState(false);
  const [editingBill, setEditingBill] = useState<RecurringBill | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<BillCategory>('Electricity');
  const [amountStr, setAmountStr] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>(displayCurrency);
  const [dueDay, setDueDay] = useState('15');
  const [isRecurring, setIsRecurring] = useState(true);
  const [notes, setNotes] = useState('');
  const [payAccountId, setPayAccountId] = useState(accounts[0]?.id || '');

  const todayDay = getPhnomPenhDayOfMonth();
  const unpaidBills = bills.filter((b) => b.lastPaidMonth !== selectedMonth);
  const upcomingReminders = unpaidBills.filter(
    (b) => Math.abs(b.dueDay - todayDay) <= 5 || b.dueDay <= todayDay
  );

  const billHistory = useMemo(
    () => transactions.filter((tx) => tx.module === 'bills'),
    [transactions]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-[#131C31]">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            វិក្កយបត្រ ទឹក ភ្លើង អ៊ីនធឺណិត
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            តាមដានថ្លៃភ្លើង ទឹក អ៊ីនធឺណិត ទូរសព្ទ ថ្លៃជួល និងការជូនដំណឹងថ្ងៃដល់កំណត់បង់ប្រាក់
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {accounts.length > 0 && (
            <select
              value={payAccountId || accounts[0]?.id || ''}
              onChange={(e) => setPayAccountId(e.target.value)}
              aria-label="គណនីបង់ប្រាក់"
              className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
            >
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  បង់ពីគណនី៖ {a.name}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={() => {
              setEditingBill(null);
              setTitle('');
              setCategory('Electricity');
              setAmountStr('');
              setCurrency(displayCurrency);
              setDueDay('15');
              setIsRecurring(true);
              setNotes('');
              setShowForm(true);
            }}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800 dark:bg-amber-400 dark:text-slate-950 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>បន្ថែមវិក្កយបត្រ</span>
          </button>
        </div>
      </div>

      {upcomingReminders.length > 0 && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 dark:border-amber-500/40 dark:bg-amber-950/30">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700 dark:text-amber-400" />
            <div className="space-y-1 text-xs text-amber-900 dark:text-amber-200">
              <p className="font-semibold">វិក្កយបត្រជិតដល់ថ្ងៃបង់ប្រាក់ ({selectedMonth})</p>
              {upcomingReminders.map((b) => (
                <p key={b.id}>
                  <strong>{b.title}</strong> ({kmLabel(b.category)}) — ដល់ថ្ងៃទី {b.dueDay} ·{' '}
                  <span className="font-mono font-bold">
                    {formatMinorMoney(b.amountMinor, b.currency)}
                  </span>
                </p>
              ))}
            </div>
          </div>
        </div>
      )}

      {showForm && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await onSaveBill({
              id: editingBill?.id,
              title: title.trim(),
              category,
              amountMinor: toMinorUnits(amountStr || '0', currency),
              currency,
              dueDay: Math.min(31, Math.max(1, parseInt(dueDay, 10) || 1)),
              isRecurring,
              notes: notes.trim(),
              lastPaidMonth: editingBill?.lastPaidMonth,
            });
            setShowForm(false);
          }}
          className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131C31]"
        >
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            {editingBill ? 'កែប្រែវិក្កយបត្រ' : 'បន្ថែមវិក្កយបត្រទឹក ភ្លើង ឬប្រចាំខែ'}
          </h3>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <label className="block text-xs text-slate-500">ឈ្មោះវិក្កយបត្រ</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="អគ្គិសនីកម្ពុជា / Metfone"
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500">ប្រភេទ</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as BillCategory)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
              >
                {BILL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {kmLabel(c)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-500">ចំនួនទឹកប្រាក់</label>
              <input
                type="number"
                required
                min={currency === 'KHR' ? '1' : '0.01'}
                step={currency === 'KHR' ? '1' : '0.01'}
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 font-mono text-sm dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500">រូបិយប័ណ្ណ</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
              >
                <option value="USD">ដុល្លារ ($)</option>
                <option value="KHR">រៀល (៛)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-500">ថ្ងៃបង់ប្រចាំខែ (១-៣១)</label>
              <input
                type="number"
                min="1"
                max="31"
                required
                value={dueDay}
                onChange={(e) => setDueDay(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 font-mono text-sm dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
              />
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={isRecurring}
                onChange={(e) => setIsRecurring(e.target.checked)}
              />
              <span>វិក្កយបត្រប្រចាំខែ</span>
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="min-h-[40px] rounded-xl border border-slate-200 px-4 text-xs text-slate-600 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
              >
                បោះបង់
              </button>
              <button
                type="submit"
                className="min-h-[40px] rounded-xl bg-teal-700 px-5 text-xs font-semibold text-white hover:bg-teal-800 dark:bg-amber-400 dark:text-slate-950 cursor-pointer"
              >
                រក្សាទុកវិក្កយបត្រ
              </button>
            </div>
          </div>
        </form>
      )}

      {bills.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-[#131C31] dark:text-slate-400">
          <Receipt className="mx-auto mb-2 h-6 w-6 opacity-50" />
          មិនទាន់មានវិក្កយបត្រនៅឡើយទេ។
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {bills.map((b) => {
            const isPaid = b.lastPaidMonth === selectedMonth;
            const acc = accounts.find((a) => a.id === payAccountId) || accounts[0];
            return (
              <div
                key={b.id}
                className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131C31]"
              >
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    {kmLabel(b.category)} · ថ្ងៃទី {b.dueDay}
                  </p>
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    {b.title}
                  </h3>
                  <p className="mt-1 font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-amber-300">
                    {formatMinorMoney(b.amountMinor, b.currency)}
                  </p>
                  <p
                    className={`mt-1 text-xs font-semibold ${
                      isPaid
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    {isPaid ? `បានបង់សម្រាប់ ${selectedMonth}` : `មិនទាន់បង់សម្រាប់ ${selectedMonth}`}
                  </p>
                </div>

                <div className="flex flex-col items-end gap-2">
                  {isPaid ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="h-4 w-4" />
                      បង់រួចហើយ
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={!acc}
                      onClick={() => acc && void onMarkPaid(b, acc)}
                      className="min-h-[38px] rounded-xl bg-teal-700 px-3.5 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 dark:bg-amber-400 dark:text-slate-950 cursor-pointer"
                    >
                      កត់ត្រាថាបានបង់
                    </button>
                  )}
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingBill(b);
                        setTitle(b.title);
                        setCategory(b.category);
                        setAmountStr(String(fromMinorUnits(b.amountMinor, b.currency)));
                        setCurrency(b.currency);
                        setDueDay(String(b.dueDay));
                        setIsRecurring(b.isRecurring);
                        setNotes(b.notes);
                        setShowForm(true);
                      }}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      aria-label="កែប្រែវិក្កយបត្រ"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDeleteBill(b.id)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer"
                      aria-label="លុបវិក្កយបត្រ"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {billHistory.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#131C31]">
          <div className="border-b border-slate-200 px-6 py-4 dark:border-slate-800">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              ប្រវត្តិការបង់វិក្កយបត្រ
            </h3>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {billHistory.map((tx) => (
              <div key={tx.id} className="flex items-center justify-between gap-4 px-6 py-3.5">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {tx.merchant}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {tx.date} · {kmLabel(tx.category)} · {kmLabel(tx.paymentMethod)}
                  </p>
                </div>
                <span className="font-mono text-sm font-semibold tabular-nums text-rose-600 dark:text-rose-400">
                  -{formatMinorMoney(tx.amountMinor, tx.currency)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

/* ----------------------------- 4. DEBTS VIEW ----------------------------- */

interface DebtsViewProps {
  uid: string;
  debts: DebtRecord[];
  displayCurrency: CurrencyCode;
  exchangeRate: number;
  onSaveDebt: (payload: {
    id?: string;
    direction: 'i_owe' | 'owed_to_me';
    personName: string;
    totalMinor: number;
    paidMinor?: number;
    currency: CurrencyCode;
    dueDate: string;
    notes: string;
  }) => Promise<void>;
  onRecordPayment: (
    debt: DebtRecord,
    amountMinor: number,
    date: string,
    note: string
  ) => Promise<void>;
  onDeleteDebt: (debtId: string) => Promise<void>;
}

export const DebtsView: React.FC<DebtsViewProps> = ({
  uid,
  debts,
  displayCurrency,
  exchangeRate,
  onSaveDebt,
  onRecordPayment,
  onDeleteDebt,
}) => {
  const [tab, setTab] = useState<'i_owe' | 'owed_to_me'>('i_owe');
  const [showForm, setShowForm] = useState(false);
  const [editingDebt, setEditingDebt] = useState<DebtRecord | null>(null);
  const [direction, setDirection] = useState<'i_owe' | 'owed_to_me'>('i_owe');
  const [personName, setPersonName] = useState('');
  const [totalStr, setTotalStr] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>(displayCurrency);
  const [dueDate, setDueDate] = useState(getPhnomPenhTodayISO());
  const [notes, setNotes] = useState('');

  const [payingDebt, setPayingDebt] = useState<DebtRecord | null>(null);
  const [payAmountStr, setPayAmountStr] = useState('');
  const [payNote, setPayNote] = useState('');

  const [expandedDebtId, setExpandedDebtId] = useState<string | null>(null);
  const [payments, setPayments] = useState<DebtPayment[]>([]);

  useEffect(() => {
    if (!expandedDebtId) {
      setPayments([]);
      return;
    }
    const q = query(
      collection(db, 'users', uid, 'debts', expandedDebtId, 'payments'),
      where('ownerId', '==', uid)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<DebtPayment, 'id'>),
        }));
        list.sort((a, b) => b.date.localeCompare(a.date));
        setPayments(list);
      },
      (err) =>
        handleFirestoreError(
          err,
          OperationType.LIST,
          `users/${uid}/debts/${expandedDebtId}/payments`
        )
    );
    return unsub;
  }, [uid, expandedDebtId]);

  const iOweTotalMinor = useMemo(
    () =>
      debts
        .filter((d) => d.direction === 'i_owe')
        .reduce(
          (sum, d) =>
            sum +
            convertMinor(
              Math.max(0, d.totalMinor - d.paidMinor),
              d.currency,
              displayCurrency,
              exchangeRate
            ),
          0
        ),
    [debts, displayCurrency, exchangeRate]
  );

  const owedToMeTotalMinor = useMemo(
    () =>
      debts
        .filter((d) => d.direction === 'owed_to_me')
        .reduce(
          (sum, d) =>
            sum +
            convertMinor(
              Math.max(0, d.totalMinor - d.paidMinor),
              d.currency,
              displayCurrency,
              exchangeRate
            ),
          0
        ),
    [debts, displayCurrency, exchangeRate]
  );

  const filteredDebts = useMemo(
    () => debts.filter((d) => d.direction === tab),
    [debts, tab]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-[#131C31]">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            គ្រប់គ្រងបំណុល (ជំពាក់គេ និងគេជំពាក់យើង)
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            កត់ត្រាបំណុល ការបង់សងខ្លះ ឬទាំងអស់ និងប្រវត្តិសងប្រាក់នីមួយៗ
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingDebt(null);
            setDirection(tab);
            setPersonName('');
            setTotalStr('');
            setCurrency(displayCurrency);
            setDueDate(getPhnomPenhTodayISO());
            setNotes('');
            setShowForm(true);
          }}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800 dark:bg-amber-400 dark:text-slate-950 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>បន្ថែមកំណត់ត្រាបំណុល</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131C31]">
          <p className="text-xs text-slate-500 dark:text-slate-400">ប្រាក់ដែលយើងជំពាក់គេនៅសល់</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-rose-600 dark:text-rose-400">
            {formatMinorMoney(iOweTotalMinor, displayCurrency)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131C31]">
          <p className="text-xs text-slate-500 dark:text-slate-400">ប្រាក់ដែលគេជំពាក់យើងនៅសល់</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
            {formatMinorMoney(owedToMeTotalMinor, displayCurrency)}
          </p>
        </div>
      </div>

      {showForm && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await onSaveDebt({
              id: editingDebt?.id,
              direction,
              personName: personName.trim(),
              totalMinor: toMinorUnits(totalStr || '0', currency),
              paidMinor: editingDebt?.paidMinor || 0,
              currency,
              dueDate,
              notes: notes.trim(),
            });
            setShowForm(false);
          }}
          className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131C31]"
        >
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            {editingDebt ? 'កែប្រែកំណត់ត្រាបំណុល' : 'បង្កើតកំណត់ត្រាបំណុលថ្មី'}
          </h3>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <label className="block text-xs text-slate-500">ប្រភេទបំណុល</label>
              <select
                value={direction}
                onChange={(e) => setDirection(e.target.value as 'i_owe' | 'owed_to_me')}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
              >
                <option value="i_owe">លុយដែលខ្ញុំជំពាក់គេ</option>
                <option value="owed_to_me">លុយដែលគេជំពាក់ខ្ញុំ</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-500">ឈ្មោះបុគ្គល / ម្ចាស់បំណុល</label>
              <input
                type="text"
                required
                value={personName}
                onChange={(e) => setPersonName(e.target.value)}
                placeholder="សុខា / ធនាគារ / មិត្តភក្តិ"
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500">ចំនួនទឹកប្រាក់សរុប</label>
              <input
                type="number"
                required
                min={currency === 'KHR' ? '1' : '0.01'}
                step={currency === 'KHR' ? '1' : '0.01'}
                value={totalStr}
                onChange={(e) => setTotalStr(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 font-mono text-sm dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500">រូបិយប័ណ្ណ</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
              >
                <option value="USD">ដុល្លារ ($)</option>
                <option value="KHR">រៀល (៛)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-500">ថ្ងៃដល់កំណត់សង</label>
              <input
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 font-mono text-sm dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
              />
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="កំណត់ចំណាំ (ស្រេចចិត្ត)..."
              className="min-h-[40px] flex-1 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="min-h-[40px] rounded-xl border border-slate-200 px-4 text-xs text-slate-600 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
              >
                បោះបង់
              </button>
              <button
                type="submit"
                className="min-h-[40px] rounded-xl bg-teal-700 px-5 text-xs font-semibold text-white hover:bg-teal-800 dark:bg-amber-400 dark:text-slate-950 cursor-pointer"
              >
                រក្សាទុកបំណុល
              </button>
            </div>
          </div>
        </form>
      )}

      {payingDebt && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const minor = toMinorUnits(payAmountStr || '0', payingDebt.currency);
            if (minor <= 0) return;
            await onRecordPayment(payingDebt, minor, getPhnomPenhTodayISO(), payNote);
            setPayingDebt(null);
            setPayAmountStr('');
            setPayNote('');
          }}
          className="rounded-2xl border border-teal-300 bg-teal-50/40 p-6 dark:border-amber-500/40 dark:bg-[#131C31]"
        >
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            កត់ត្រាការសងប្រាក់ — {payingDebt.personName} (នៅសល់៖{' '}
            {formatMinorMoney(payingDebt.totalMinor - payingDebt.paidMinor, payingDebt.currency)})
          </h3>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <input
              type="number"
              required
              min={payingDebt.currency === 'KHR' ? '1' : '0.01'}
              step={payingDebt.currency === 'KHR' ? '1' : '0.01'}
              value={payAmountStr}
              onChange={(e) => setPayAmountStr(e.target.value)}
              placeholder={`ចំនួនទឹកប្រាក់ (${payingDebt.currency})`}
              className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 font-mono text-sm dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
            />
            <input
              type="text"
              value={payNote}
              onChange={(e) => setPayNote(e.target.value)}
              placeholder="កំណត់ចំណាំការបង់សង..."
              className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
            />
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setPayingDebt(null)}
              className="min-h-[40px] rounded-xl border border-slate-200 px-4 text-xs text-slate-600 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
            >
              បោះបង់
            </button>
            <button
              type="submit"
              className="min-h-[40px] rounded-xl bg-teal-700 px-5 text-xs font-semibold text-white hover:bg-teal-800 dark:bg-amber-400 dark:text-slate-950 cursor-pointer"
            >
              រក្សាទុកការសងប្រាក់
            </button>
          </div>
        </form>
      )}

      <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-[#0B1220]">
        <button
          type="button"
          onClick={() => setTab('i_owe')}
          className={`min-h-[38px] rounded-lg px-4 text-xs font-semibold cursor-pointer ${
            tab === 'i_owe'
              ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1E293B] dark:text-white'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          លុយដែលខ្ញុំជំពាក់គេ
        </button>
        <button
          type="button"
          onClick={() => setTab('owed_to_me')}
          className={`min-h-[38px] rounded-lg px-4 text-xs font-semibold cursor-pointer ${
            tab === 'owed_to_me'
              ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1E293B] dark:text-white'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          លុយដែលគេជំពាក់ខ្ញុំ
        </button>
      </div>

      {filteredDebts.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-[#131C31] dark:text-slate-400">
          <HandCoins className="mx-auto mb-2 h-6 w-6 opacity-50" />
          មិនទាន់មានទិន្នន័យបំណុលក្នុងផ្នែកនេះទេ។
        </div>
      ) : (
        <div className="space-y-4">
          {filteredDebts.map((d) => {
            const remaining = Math.max(0, d.totalMinor - d.paidMinor);
            const isExpanded = expandedDebtId === d.id;
            return (
              <div
                key={d.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131C31]"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                        {d.personName}
                      </h3>
                      <span
                        className={`text-xs font-semibold ${
                          d.status === 'paid'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : d.status === 'partial'
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        · {kmLabel(d.status)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      ថ្ងៃកំណត់៖ {d.dueDate} · សរុប {formatMinorMoney(d.totalMinor, d.currency)} ·
                      បានសង {formatMinorMoney(d.paidMinor, d.currency)}
                      {d.notes ? ` · ${d.notes}` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div className="text-right">
                      <p className="text-[11px] text-slate-500">នៅសល់</p>
                      <p className="font-mono text-base font-bold tabular-nums text-slate-900 dark:text-amber-300">
                        {formatMinorMoney(remaining, d.currency)}
                      </p>
                    </div>
                    {d.status !== 'paid' && (
                      <button
                        type="button"
                        onClick={() => {
                          setPayingDebt(d);
                          setPayAmountStr(String(fromMinorUnits(remaining, d.currency)));
                        }}
                        className="min-h-[36px] rounded-xl bg-teal-700 px-3.5 text-xs font-semibold text-white hover:bg-teal-800 dark:bg-amber-400 dark:text-slate-950 cursor-pointer"
                      >
                        កត់ត្រាការសង
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setExpandedDebtId(isExpanded ? null : d.id)}
                      className="min-h-[36px] rounded-xl border border-slate-200 px-3 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      {isExpanded ? 'លាក់ប្រវត្តិ' : 'ប្រវត្តិសងប្រាក់'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDeleteDebt(d.id)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer"
                      aria-label="លុបបំណុល"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="mt-4 border-t border-slate-100 pt-4 dark:border-slate-800">
                    {payments.length === 0 ? (
                      <p className="text-xs text-slate-500">មិនទាន់មានប្រវត្តិសងប្រាក់ទេ។</p>
                    ) : (
                      <div className="space-y-2">
                        {payments.map((p) => (
                          <div
                            key={p.id}
                            className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300"
                          >
                            <span>
                              {p.date} {p.note ? `· ${p.note}` : ''}
                            </span>
                            <span className="font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                              {formatMinorMoney(p.amountMinor, p.currency)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
