import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, ArrowDownLeft, ArrowUpRight, Wallet } from 'lucide-react';
import {
  computeFinancialSummary,
  convertMinor,
  formatMinorMoney,
  formatMonthLabel,
  fromMinorUnits,
} from '../lib/money';
import {
  CurrencyCode,
  FinancialAccount,
  LanguageCode,
  MonthlyBudget,
  SavingsGoal,
  Transaction,
} from '../types/finance';
import { kmLabel, t } from '../lib/i18n';

interface DashboardViewProps {
  accounts: FinancialAccount[];
  transactions: Transaction[];
  budgets: MonthlyBudget[];
  goals: SavingsGoal[];
  displayCurrency: CurrencyCode;
  exchangeRate: number;
  selectedMonth: string;
  lang: LanguageCode;
  onOpenAddAccount: () => void;
  onOpenTransactions: () => void;
  onOpenBudgets: () => void;
}

const CHART_COLORS = ['#0F766E', '#F59E0B', '#3B82F6', '#EC4899', '#8B5CF6', '#10B981'];

export const DashboardView: React.FC<DashboardViewProps> = ({
  accounts,
  transactions,
  budgets,
  goals,
  displayCurrency,
  exchangeRate,
  selectedMonth,
  lang,
  onOpenAddAccount,
  onOpenTransactions,
  onOpenBudgets,
}) => {
  const allTime = useMemo(
    () => computeFinancialSummary(transactions, displayCurrency),
    [transactions, displayCurrency]
  );

  const monthSummary = useMemo(
    () => computeFinancialSummary(transactions, displayCurrency, selectedMonth),
    [transactions, displayCurrency, selectedMonth]
  );

  const totalSavingsMinor = useMemo(
    () =>
      goals.reduce(
        (sum, g) => sum + convertMinor(g.currentMinor, g.currency, displayCurrency, exchangeRate),
        0
      ),
    [goals, displayCurrency, exchangeRate]
  );

  const accountBalanceMinor = useMemo(
    () =>
      accounts.reduce((sum, acc) => {
        const usdPart = convertMinor(acc.balanceMinor, 'USD', displayCurrency, exchangeRate);
        const khrPart = convertMinor(acc.khrBalanceMinor, 'KHR', displayCurrency, exchangeRate);
        return sum + usdPart + khrPart;
      }, 0),
    [accounts, displayCurrency, exchangeRate]
  );

  const availableBalanceMinor =
    accounts.length > 0 ? accountBalanceMinor : allTime.availableBalanceMinor;

  const overallBudget = useMemo(
    () => budgets.find((b) => b.month === selectedMonth && b.scope === 'overall') || null,
    [budgets, selectedMonth]
  );

  // Monthly Income vs Expenses (last 6 months)
  const monthlyChartData = useMemo(() => {
    const [y, m] = selectedMonth.split('-').map(Number);
    const items: { key: string; month: string; income: number; expenses: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(y, m - 1 - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = `ខែ${String(d.getMonth() + 1).padStart(2, '0')}`;
      const sum = computeFinancialSummary(transactions, displayCurrency, key);
      items.push({
        key,
        month: label,
        income: fromMinorUnits(sum.totalIncomeMinor, displayCurrency),
        expenses: fromMinorUnits(sum.totalExpensesMinor, displayCurrency),
      });
    }
    return items;
  }, [transactions, displayCurrency, selectedMonth]);

  // Expense Breakdown Chart (selected month)
  const categoryBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    for (const tx of transactions) {
      if (tx.type === 'expense' && tx.date.startsWith(selectedMonth)) {
        const val = convertMinor(tx.amountMinor, tx.currency, displayCurrency, tx.exchangeRateUsed);
        const key = tx.module === 'fuel' ? 'Fuel' : tx.category;
        map.set(key, (map.get(key) || 0) + val);
      }
    }
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name, minor]) => ({
        name: kmLabel(name),
        minor,
        value: fromMinorUnits(minor, displayCurrency),
      }));
  }, [transactions, displayCurrency, selectedMonth]);

  const budgetStatuses = useMemo(() => {
    const active = budgets.filter((b) => b.month === selectedMonth);
    return active.map((b) => {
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
  }, [budgets, transactions, selectedMonth]);

  const budgetAlerts = budgetStatuses.filter((b) => !b.isUnlimited && b.pct >= 80);

  return (
    <div className="space-y-6">
      {accounts.length === 0 && (
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-[#131C31]">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              បន្ថែមកាបូបលុយ ឬគណនីធនាគារដំបូងរបស់អ្នក
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              បង្កើតកាបូបលុយសុទ្ធ ធនាគារ ABA ឬអេស៊ីលីដា ដើម្បីចាប់ផ្តើមកត់ត្រាប្រតិបត្តិការ USD និង KHR។
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAddAccount}
            className="min-h-[44px] rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 dark:bg-amber-400 dark:text-slate-950 cursor-pointer whitespace-nowrap shrink-0"
          >
            បង្កើតគណនីដំបូង
          </button>
        </div>
      )}

      {/* Budget Alert Banner */}
      {budgetAlerts.length > 0 && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 dark:border-amber-500/40 dark:bg-amber-950/30">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700 dark:text-amber-400" />
            <div className="space-y-1 text-xs">
              <p className="font-semibold text-amber-900 dark:text-amber-200">
                ការជូនដំណឹងថវិកាជិតអស់ ({formatMonthLabel(selectedMonth)})
              </p>
              {budgetAlerts.map((b) => (
                <p key={b.id} className="text-amber-800 dark:text-amber-300">
                  <strong>{kmLabel(b.category)}</strong> បានប្រើអស់{' '}
                  <span className="font-mono font-bold">{b.pct}%</span> (
                  {formatMinorMoney(b.spentMinor, b.currency)} /{' '}
                  {formatMinorMoney(b.limitMinor, b.currency)})។
                </p>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Top 5 Core KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131C31]">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t(lang, 'availableBalance')}
          </p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-amber-300">
            {formatMinorMoney(availableBalanceMinor, displayCurrency)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {accounts.length} គណនី · សាច់ប្រាក់សុទ្ធ
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131C31]">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t(lang, 'totalIncome')} ({selectedMonth})
          </p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
            +{formatMinorMoney(monthSummary.totalIncomeMinor, displayCurrency)}
          </p>
          <p className="mt-1 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
            សរុបទាំងអស់៖ {formatMinorMoney(allTime.totalIncomeMinor, displayCurrency)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131C31]">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t(lang, 'totalExpenses')} ({selectedMonth})
          </p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-rose-700 dark:text-rose-400">
            -{formatMinorMoney(monthSummary.totalExpensesMinor, displayCurrency)}
          </p>
          <p className="mt-1 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
            សរុបទាំងអស់៖ {formatMinorMoney(allTime.totalExpensesMinor, displayCurrency)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131C31]">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t(lang, 'totalSavings')}
          </p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-teal-700 dark:text-teal-400">
            {formatMinorMoney(totalSavingsMinor, displayCurrency)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {goals.length} គោលដៅសន្សំកំពុងដំណើរការ
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131C31]">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t(lang, 'monthlyBudget')}
          </p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {overallBudget
              ? overallBudget.isUnlimited
                ? 'គ្មានដែនកំណត់'
                : formatMinorMoney(overallBudget.limitMinor, overallBudget.currency)
              : 'មិនទាន់កំណត់'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {overallBudget && !overallBudget.isUnlimited
              ? `ចំណាយរួច៖ ${formatMinorMoney(monthSummary.totalExpensesMinor, displayCurrency)}`
              : 'កំណត់ក្នុងផ្នែកថវិកា'}
          </p>
        </div>
      </div>

      {/* Recharts: Monthly Income vs Expenses + Expense Breakdown */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-[#131C31]">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                ចំណូល និងចំណាយប្រចាំខែ
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                បង្ហាញជា {displayCurrency} រយៈពេល ៦ ខែចុងក្រោយ
              </p>
            </div>
          </div>
          <div className="mt-5 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#94A3B8' }} />
                <YAxis tick={{ fontSize: 12, fill: '#94A3B8' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    border: '1px solid #1E293B',
                    borderRadius: '12px',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="income" name="ចំណូល" fill="#10B981" radius={[6, 6, 0, 0]} />
                <Bar dataKey="expenses" name="ចំណាយ" fill="#F43F5E" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5 dark:border-slate-800 dark:bg-[#131C31]">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            សមាមាត្រចំណាយ ({formatMonthLabel(selectedMonth)})
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            តាមប្រភេទគិតជា {displayCurrency}
          </p>

          {categoryBreakdown.length === 0 ? (
            <div className="flex h-64 items-center justify-center text-sm text-slate-500 dark:text-slate-400">
              មិនទាន់មានចំណាយក្នុងខែនេះនៅឡើយទេ។
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryBreakdown}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={48}
                      outerRadius={78}
                      paddingAngle={3}
                    >
                      {categoryBreakdown.map((_, idx) => (
                        <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2.5">
                {categoryBreakdown.map((item, idx) => (
                  <div key={item.name} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 truncate text-slate-700 dark:text-slate-300">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-xs"
                        style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                      />
                      <span className="truncate">{item.name}</span>
                    </span>
                    <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                      {formatMinorMoney(item.minor, displayCurrency)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Budget Usage Progress + Accounts Summary + Recent Transactions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5 dark:border-slate-800 dark:bg-[#131C31]">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              វឌ្ឍនភាពការប្រើប្រាស់ថវិកា
            </h3>
            <button
              type="button"
              onClick={onOpenBudgets}
              className="text-xs font-semibold text-teal-700 hover:underline dark:text-amber-300 cursor-pointer"
            >
              គ្រប់គ្រង
            </button>
          </div>
          {budgetStatuses.length === 0 ? (
            <p className="mt-6 text-sm text-slate-500 dark:text-slate-400">
              មិនទាន់មានថវិកាកំណត់សម្រាប់ {selectedMonth} ទេ។ សូមកំណត់ថវិកាសាំង ចំណាយប្រចាំថ្ងៃ ឬថវិកាសរុប។
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              {budgetStatuses.slice(0, 5).map((b) => (
                <div key={b.id}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {kmLabel(b.category)}
                    </span>
                    <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                      {b.isUnlimited
                        ? `${formatMinorMoney(b.spentMinor, b.currency)} · គ្មានដែនកំណត់`
                        : `${formatMinorMoney(b.spentMinor, b.currency)} / ${formatMinorMoney(b.limitMinor, b.currency)} (${b.pct}%)`}
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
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
                </div>
              ))}
            </div>
          )}

          <div className="mt-6 border-t border-slate-200 pt-5 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                កាបូបលុយ និងគណនីធនាគារ
              </h4>
              <button
                type="button"
                onClick={onOpenAddAccount}
                className="text-xs font-semibold text-teal-700 hover:underline dark:text-amber-300 cursor-pointer"
              >
                + បន្ថែមគណនី
              </button>
            </div>
            <div className="mt-3 space-y-2.5">
              {accounts.map((acc) => (
                <div key={acc.id} className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2 text-slate-700 dark:text-slate-200">
                    <Wallet className="h-4 w-4 text-slate-400" />
                    <span>{acc.name}</span>
                  </span>
                  <span className="font-mono text-xs font-semibold tabular-nums text-slate-900 dark:text-white">
                    {formatMinorMoney(acc.balanceMinor, 'USD')}
                    {acc.khrBalanceMinor !== 0
                      ? ` · ${formatMinorMoney(acc.khrBalanceMinor, 'KHR')}`
                      : ''}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white lg:col-span-7 dark:border-slate-800 dark:bg-[#131C31]">
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                ប្រតិបត្តិការថ្មីៗ
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                លំហូរសាច់ប្រាក់ខែនេះ៖{' '}
                {formatMinorMoney(monthSummary.availableBalanceMinor, displayCurrency)}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenTransactions}
              className="text-xs font-semibold text-teal-700 hover:underline dark:text-amber-300 cursor-pointer"
            >
              មើលទាំងអស់
            </button>
          </div>
          {transactions.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
              មិនទាន់មានប្រតិបត្តិការនៅឡើយទេ។ សូមចុច «កត់ត្រាប្រតិបត្តិការ» ដើម្បីចាប់ផ្តើម។
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {transactions.slice(0, 7).map((tx) => (
                <div
                  key={tx.id}
                  className="flex items-center justify-between gap-4 px-6 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        tx.type === 'income'
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400'
                          : tx.type === 'transfer'
                            ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400'
                            : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {tx.type === 'income' ? (
                        <ArrowDownLeft className="h-4 w-4" />
                      ) : (
                        <ArrowUpRight className="h-4 w-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                        {tx.merchant}
                      </p>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {tx.date} · {kmLabel(tx.subCategory || tx.category)} ·{' '}
                        {kmLabel(tx.paymentMethod)}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 font-mono text-sm font-semibold tabular-nums ${
                      tx.type === 'income'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : tx.type === 'transfer'
                          ? 'text-blue-600 dark:text-blue-400'
                          : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {tx.type === 'income' ? '+' : tx.type === 'expense' ? '-' : ''}
                    {formatMinorMoney(tx.amountMinor, tx.currency)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
