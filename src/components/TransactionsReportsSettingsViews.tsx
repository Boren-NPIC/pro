import React, { useMemo, useState } from 'react';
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
import {
  Download,
  FileSpreadsheet,
  Image as ImageIcon,
  Pencil,
  Printer,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  computeFinancialSummary,
  convertMinor,
  formatMinorMoney,
  fromMinorUnits,
  getPhnomPenhTodayISO,
} from '../lib/money';
import { kmLabel } from '../lib/i18n';
import {
  CurrencyCode,
  FinancialAccount,
  LanguageCode,
  MonthlyBudget,
  SavingsGoal,
  ThemePreference,
  Transaction,
  UserProfile,
} from '../types/finance';
import { InstallDistributionView } from './InstallDistributionView';

/* ----------------------------- 1. TRANSACTIONS VIEW ----------------------------- */

interface TransactionsViewProps {
  transactions: Transaction[];
  accounts: FinancialAccount[];
  onEditTx: (tx: Transaction) => void;
  onDeleteTx: (tx: Transaction) => Promise<void>;
}

export const TransactionsView: React.FC<TransactionsViewProps> = ({
  transactions,
  accounts,
  onEditTx,
  onDeleteTx,
}) => {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'income' | 'expense' | 'transfer'>('all');
  const [moduleFilter, setModuleFilter] = useState<string>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);

  const accountMap = useMemo(() => new Map(accounts.map((a) => [a.id, a.name])), [accounts]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = transactions.filter((tx) => {
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (moduleFilter !== 'all' && tx.module !== moduleFilter) return false;
      if (dateFrom && tx.date < dateFrom) return false;
      if (dateTo && tx.date > dateTo) return false;
      if (q) {
        const hay = `${tx.merchant} ${tx.category} ${tx.subCategory} ${tx.note}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return sortOrder === 'newest'
      ? list
      : [...list].sort((a, b) => a.date.localeCompare(b.date));
  }, [transactions, search, typeFilter, moduleFilter, dateFrom, dateTo, sortOrder]);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131C31]">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ស្វែងរក ហាង ប្រភេទ កំណត់ចំណាំ..."
              className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs outline-none focus:border-teal-700 dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
            />
          </div>
          <select
            value={typeFilter}
            onChange={(e) =>
              setTypeFilter(e.target.value as 'all' | 'income' | 'expense' | 'transfer')
            }
            className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
          >
            <option value="all">គ្រប់ប្រភេទ</option>
            <option value="expense">ចំណាយ</option>
            <option value="income">ចំណូល</option>
            <option value="transfer">ផ្ទេរប្រាក់</option>
          </select>
          <select
            value={moduleFilter}
            onChange={(e) => setModuleFilter(e.target.value)}
            className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
          >
            <option value="all">គ្រប់ផ្នែកទាំងអស់</option>
            <option value="fuel">ថ្លៃសាំង</option>
            <option value="daily">ចំណាយប្រចាំថ្ងៃ</option>
            <option value="shopping">ទិញទំនិញ</option>
            <option value="travel">ដើរលេង</option>
            <option value="bills">វិក្កយបត្រ</option>
            <option value="salary">ប្រាក់ខែ</option>
            <option value="other_income">ចំណូលបន្ថែម</option>
            <option value="savings">ប្រាក់សន្សំ</option>
          </select>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            aria-label="ចាប់ពីថ្ងៃ"
            className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 font-mono text-xs dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
          />
          <div className="flex gap-2">
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              aria-label="ដល់ថ្ងៃ"
              className="min-h-[40px] flex-1 rounded-xl border border-slate-200 bg-white px-3 font-mono text-xs dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
            />
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as 'newest' | 'oldest')}
              aria-label="លំដាប់"
              className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-2 text-xs dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
            >
              <option value="newest">ថ្មីបំផុត</option>
              <option value="oldest">ចាស់បំផុត</option>
            </select>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#131C31]">
        <div className="border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            ប្រតិបត្តិការទាំងអស់ ({filtered.length})
          </h2>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            មិនមានប្រតិបត្តិការត្រូវនឹងការស្វែងរករបស់អ្នកទេ។
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.map((tx) => (
              <div
                key={tx.id}
                className="flex flex-col justify-between gap-3 px-6 py-3.5 sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 items-center gap-3">
                  {tx.receiptDataUrl && (
                    <button
                      type="button"
                      onClick={() => setReceiptPreview(tx.receiptDataUrl)}
                      className="shrink-0 cursor-pointer"
                      aria-label="មើលវិក្កយបត្រ"
                    >
                      <img
                        src={tx.receiptDataUrl}
                        alt="វិក្កយបត្រ"
                        className="h-10 w-10 rounded-lg object-cover ring-1 ring-slate-200 dark:ring-slate-700"
                      />
                    </button>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                      {kmLabel(tx.merchant)}
                      {tx.quantity > 1 ? ` (×${tx.quantity})` : ''}
                    </p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {tx.date} · {kmLabel(tx.category)}
                      {tx.subCategory ? ` (${kmLabel(tx.subCategory)})` : ''} ·{' '}
                      {accountMap.get(tx.accountId) || 'គណនី'}
                      {tx.note ? ` · ${tx.note}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 sm:justify-end">
                  <span
                    className={`font-mono text-sm font-semibold tabular-nums ${
                      tx.type === 'income'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : tx.type === 'transfer'
                          ? 'text-blue-600 dark:text-blue-400'
                          : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {tx.type === 'income' ? '+' : tx.type === 'expense' ? '-' : ''}
                    {formatMinorMoney(tx.amountMinor, tx.currency)}
                  </span>

                  {tx.receiptDataUrl && (
                    <button
                      type="button"
                      onClick={() => setReceiptPreview(tx.receiptDataUrl)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      aria-label="មើលរូបភាពវិក្កយបត្រ"
                    >
                      <ImageIcon className="h-3.5 w-3.5" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onEditTx(tx)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    aria-label="កែប្រែ"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>

                  {confirmDeleteId === tx.id ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={async () => {
                          await onDeleteTx(tx);
                          setConfirmDeleteId(null);
                        }}
                        className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer"
                      >
                        បញ្ជាក់លុប
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-600 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
                      >
                        ទេ
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(tx.id)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:text-rose-600 cursor-pointer"
                      aria-label="លុបប្រតិបត្តិការ"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {receiptPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4">
          <div className="relative max-h-[90vh] max-w-lg rounded-2xl bg-white p-3 dark:bg-[#131C31]">
            <button
              type="button"
              onClick={() => setReceiptPreview(null)}
              className="absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-full bg-slate-900/70 text-white cursor-pointer"
              aria-label="បិទ"
            >
              <X className="h-4 w-4" />
            </button>
            <img
              src={receiptPreview}
              alt="រូបភាពវិក្កយបត្រពេញ"
              className="max-h-[82vh] w-full rounded-xl object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
};

/* ----------------------------- 2. REPORTS & EXPORTS ----------------------------- */

interface ReportsViewProps {
  transactions: Transaction[];
  budgets: MonthlyBudget[];
  goals: SavingsGoal[];
  displayCurrency: CurrencyCode;
  exchangeRate: number;
  selectedMonth: string;
}

const REPORT_COLORS = ['#0F766E', '#F59E0B', '#3B82F6', '#EC4899', '#8B5CF6', '#10B981'];

function triggerBlobDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

const PERIOD_LABELS: Record<'daily' | 'weekly' | 'monthly' | 'yearly' | 'custom', string> = {
  daily: 'ប្រចាំថ្ងៃ',
  weekly: 'ប្រចាំសប្តាហ៍',
  monthly: 'ប្រចាំខែ',
  yearly: 'ប្រចាំឆ្នាំ',
  custom: 'កំណត់ថ្ងៃដោយខ្លួនឯង',
};

export const ReportsView: React.FC<ReportsViewProps> = ({
  transactions,
  budgets,
  goals,
  displayCurrency,
  exchangeRate,
  selectedMonth,
}) => {
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly' | 'yearly' | 'custom'>(
    'monthly'
  );
  const today = getPhnomPenhTodayISO();
  const [customFrom, setCustomFrom] = useState(`${selectedMonth}-01`);
  const [customTo, setCustomTo] = useState(today);

  const periodTxs = useMemo(() => {
    return transactions.filter((tx) => {
      if (period === 'daily') return tx.date === today;
      if (period === 'weekly') {
        const d = new Date(today);
        d.setDate(d.getDate() - 6);
        const start = d.toISOString().slice(0, 10);
        return tx.date >= start && tx.date <= today;
      }
      if (period === 'monthly') return tx.date.startsWith(selectedMonth);
      if (period === 'yearly') return tx.date.startsWith(selectedMonth.slice(0, 4));
      return (!customFrom || tx.date >= customFrom) && (!customTo || tx.date <= customTo);
    });
  }, [transactions, period, today, selectedMonth, customFrom, customTo]);

  const summary = useMemo(
    () => computeFinancialSummary(periodTxs, displayCurrency),
    [periodTxs, displayCurrency]
  );

  const totalSavingsMinor = useMemo(
    () =>
      goals.reduce(
        (sum, g) => sum + convertMinor(g.currentMinor, g.currency, displayCurrency, exchangeRate),
        0
      ),
    [goals, displayCurrency, exchangeRate]
  );

  const topCategories = useMemo(() => {
    const map = new Map<string, number>();
    for (const tx of periodTxs) {
      if (tx.type !== 'expense') continue;
      const val = convertMinor(tx.amountMinor, tx.currency, displayCurrency, tx.exchangeRateUsed);
      const label = tx.module === 'fuel' ? 'Fuel' : tx.category;
      map.set(label, (map.get(label) || 0) + val);
    }
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name, minor]) => ({
        name: kmLabel(name),
        minor,
        value: fromMinorUnits(minor, displayCurrency),
      }));
  }, [periodTxs, displayCurrency]);

  const monthlyComparison = useMemo(() => {
    const [y, m] = selectedMonth.split('-').map(Number);
    const rows: { month: string; income: number; expenses: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(y, m - 1 - i, 1);
      const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const sum = computeFinancialSummary(transactions, displayCurrency, ym);
      rows.push({
        month: `ខែ${String(d.getMonth() + 1).padStart(2, '0')}`,
        income: fromMinorUnits(sum.totalIncomeMinor, displayCurrency),
        expenses: fromMinorUnits(sum.totalExpensesMinor, displayCurrency),
      });
    }
    return rows;
  }, [transactions, displayCurrency, selectedMonth]);

  const exportCSV = () => {
    const header = [
      'Date',
      'Type',
      'Module',
      'Category',
      'Merchant',
      'Amount',
      'Currency',
      'Rate',
      'PaymentMethod',
      'Note',
    ];
    const escape = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = periodTxs.map((tx) =>
      [
        tx.date,
        tx.type,
        tx.module,
        tx.category,
        tx.merchant,
        fromMinorUnits(tx.amountMinor, tx.currency),
        tx.currency,
        tx.exchangeRateUsed,
        tx.paymentMethod,
        tx.note,
      ]
        .map(escape)
        .join(',')
    );
    const bom = '\uFEFF';
    triggerBlobDownload(
      `borina-report-${period}-${today}.csv`,
      bom + [header.join(','), ...rows].join('\n'),
      'text/csv;charset=utf-8'
    );
  };

  const exportExcel = () => {
    const escXml = (s: string | number) =>
      String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const xmlRows = periodTxs
      .map(
        (tx) =>
          `<Row><Cell><Data ss:Type="String">${escXml(tx.date)}</Data></Cell><Cell><Data ss:Type="String">${escXml(kmLabel(tx.type))}</Data></Cell><Cell><Data ss:Type="String">${escXml(kmLabel(tx.category))}</Data></Cell><Cell><Data ss:Type="String">${escXml(tx.merchant)}</Data></Cell><Cell><Data ss:Type="Number">${fromMinorUnits(tx.amountMinor, tx.currency)}</Data></Cell><Cell><Data ss:Type="String">${escXml(tx.currency)}</Data></Cell></Row>`
      )
      .join('');
    const xml = `<?xml version="1.0" encoding="UTF-8"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="របាយការណ៍ហិរញ្ញវត្ថុ"><Table><Row><Cell><Data ss:Type="String">កាលបរិច្ឆេទ</Data></Cell><Cell><Data ss:Type="String">ប្រភេទ</Data></Cell><Cell><Data ss:Type="String">ចំណាត់ថ្នាក់</Data></Cell><Cell><Data ss:Type="String">ការពិពណ៌នា</Data></Cell><Cell><Data ss:Type="String">ចំនួនទឹកប្រាក់</Data></Cell><Cell><Data ss:Type="String">រូបិយប័ណ្ណ</Data></Cell></Row>${xmlRows}</Table></Worksheet></Workbook>`;
    triggerBlobDownload(
      `borina-report-${period}-${today}.xls`,
      xml,
      'application/vnd.ms-excel;charset=utf-8'
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-[#131C31]">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            របាយការណ៍ និងការវិភាគហិរញ្ញវត្ថុ
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            របាយការណ៍ប្រចាំថ្ងៃ សប្តាហ៍ ខែ ឆ្នាំ · នាំចេញជា CSV, Excel (.xls) និង PDF
          </p>
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          <button
            type="button"
            onClick={exportCSV}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={exportExcel}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span>Excel (.xls)</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800 dark:bg-amber-400 dark:text-slate-950 cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>បោះពុម្ព / PDF</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#131C31] print:hidden">
        <div className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1 dark:bg-[#0B1220]">
          {(['daily', 'weekly', 'monthly', 'yearly', 'custom'] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriod(p)}
              className={`min-h-[34px] rounded-lg px-3 text-xs font-semibold cursor-pointer ${
                period === p
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1E293B] dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {PERIOD_LABELS[p]}
            </button>
          ))}
        </div>
        {period === 'custom' && (
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={customFrom}
              onChange={(e) => setCustomFrom(e.target.value)}
              className="min-h-[36px] rounded-xl border border-slate-200 bg-white px-3 font-mono text-xs dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
            />
            <span className="text-xs text-slate-400">ដល់</span>
            <input
              type="date"
              value={customTo}
              onChange={(e) => setCustomTo(e.target.value)}
              className="min-h-[36px] rounded-xl border border-slate-200 bg-white px-3 font-mono text-xs dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
            />
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131C31]">
          <p className="text-xs text-slate-500">ចំណូលសរុប</p>
          <p className="mt-2 font-mono text-xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
            +{formatMinorMoney(summary.totalIncomeMinor, displayCurrency)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131C31]">
          <p className="text-xs text-slate-500">ចំណាយសរុប</p>
          <p className="mt-2 font-mono text-xl font-bold tabular-nums text-rose-600 dark:text-rose-400">
            -{formatMinorMoney(summary.totalExpensesMinor, displayCurrency)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131C31]">
          <p className="text-xs text-slate-500">លំហូរសាច់ប្រាក់សុទ្ធ</p>
          <p className="mt-2 font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-amber-300">
            {formatMinorMoney(summary.totalIncomeMinor - summary.totalExpensesMinor, displayCurrency)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131C31]">
          <p className="text-xs text-slate-500">ប្រាក់សន្សំសរុប</p>
          <p className="mt-2 font-mono text-xl font-bold tabular-nums text-teal-700 dark:text-teal-400">
            {formatMinorMoney(totalSavingsMinor, displayCurrency)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-[#131C31]">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            ប្រៀបធៀបចំណូល និងចំណាយ ៦ ខែ
          </h3>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyComparison}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#94A3B8' }} />
                <YAxis tick={{ fontSize: 12, fill: '#94A3B8' }} />
                <Tooltip />
                <Bar dataKey="income" name="ចំណូល" fill="#10B981" radius={[6, 6, 0, 0]} />
                <Bar dataKey="expenses" name="ចំណាយ" fill="#F43F5E" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5 dark:border-slate-800 dark:bg-[#131C31]">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            ប្រភេទចំណាយខ្ពស់បំផុត ({PERIOD_LABELS[period]})
          </h3>
          {topCategories.length === 0 ? (
            <div className="flex h-64 items-center justify-center text-sm text-slate-500">
              មិនមានចំណាយក្នុងអំឡុងពេលនេះទេ។
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={topCategories}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={44}
                      outerRadius={74}
                      paddingAngle={3}
                    >
                      {topCategories.map((_, i) => (
                        <Cell key={i} fill={REPORT_COLORS[i % REPORT_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2 text-xs">
                {topCategories.map((c, i) => (
                  <div key={c.name} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 truncate">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-xs"
                        style={{ backgroundColor: REPORT_COLORS[i % REPORT_COLORS.length] }}
                      />
                      <span className="truncate">{c.name}</span>
                    </span>
                    <span className="font-mono font-semibold tabular-nums">
                      {formatMinorMoney(c.minor, displayCurrency)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131C31]">
        <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
          សង្ខេបថវិកាប្រចាំខែ ({selectedMonth})
        </h3>
        <div className="mt-3 text-xs text-slate-500">
          មានថវិកាចំនួន {budgets.filter((b) => b.month === selectedMonth).length} ត្រូវបានកំណត់សម្រាប់{' '}
          {selectedMonth}។
        </div>
      </div>
    </div>
  );
};

/* ----------------------------- 3. SETTINGS & INSTALL HUB ----------------------------- */

interface SettingsViewProps {
  profile: UserProfile;
  transactions: Transaction[];
  accounts: FinancialAccount[];
  budgets: MonthlyBudget[];
  goals: SavingsGoal[];
  onUpdateProfile: (updates: Partial<UserProfile>) => Promise<void>;
  onResetPasswordEmail: () => Promise<void>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  profile,
  transactions,
  accounts,
  budgets,
  goals,
  onUpdateProfile,
  onResetPasswordEmail,
}) => {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [language, setLanguage] = useState<LanguageCode>('km');
  const [currency, setCurrency] = useState<CurrencyCode>(profile.currency);
  const [exchangeRate, setExchangeRate] = useState(String(profile.exchangeRate || 4050));
  const [theme, setTheme] = useState<ThemePreference>(profile.theme || 'system');
  const [notifyBudgetAlerts, setNotifyBudgetAlerts] = useState(profile.notifyBudgetAlerts);
  const [notifyBillReminders, setNotifyBillReminders] = useState(profile.notifyBillReminders);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      await onUpdateProfile({
        displayName: displayName.trim(),
        language,
        currency,
        exchangeRate: Math.max(100, Number(exchangeRate) || 4050),
        theme,
        notifyBudgetAlerts,
        notifyBillReminders,
      });
      setFeedback('បានរក្សាទុកការកំណត់ទៅក្នុងគណនី Cloud ដោយជោគជ័យ។');
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadBackup = () => {
    const backup = {
      exportedAt: new Date().toISOString(),
      app: 'BORINA PERSONAL FINANCE PRO',
      profile,
      accounts,
      transactions,
      budgets,
      goals,
    };
    triggerBlobDownload(
      `borina-finance-backup-${getPhnomPenhTodayISO()}.json`,
      JSON.stringify(backup, null, 2),
      'application/json'
    );
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSave}
        className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131C31]"
      >
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          ការកំណត់ប្រវត្តិរូប ភាសា រូបិយប័ណ្ណ និងពណ៌ផ្ទៃ
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          ប្រតិបត្តិការចាស់ៗរក្សាទុកអត្រាប្តូរប្រាក់ដើមរបស់វាជានិច្ច ទោះបីជាអ្នកផ្លាស់ប្តូរអត្រាប្តូរប្រាក់ថ្ងៃនេះក៏ដោយ។
        </p>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="block text-xs text-slate-500">ឈ្មោះពេញ</label>
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-500">ភាសាកម្មវិធី</label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as LanguageCode)}
              className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
            >
              <option value="km">ភាសាខ្មែរ (Khmer OS Siemreap)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-500">រូបិយប័ណ្ណគោលសម្រាប់បង្ហាញ</label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
            >
              <option value="USD">ដុល្លារ USD ($)</option>
              <option value="KHR">រៀល KHR (៛)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-500">អត្រាប្តូរប្រាក់ (រៀល ក្នុង ១ ដុល្លារ)</label>
            <input
              type="number"
              min="100"
              step="1"
              required
              value={exchangeRate}
              onChange={(e) => setExchangeRate(e.target.value)}
              className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 font-mono text-sm dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-500">ពណ៌ផ្ទៃកម្មវិធី</label>
            <select
              value={theme}
              onChange={(e) => setTheme(e.target.value as ThemePreference)}
              className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
            >
              <option value="system">ស្វ័យប្រវត្តិតាមប្រព័ន្ធ</option>
              <option value="dark">ពណ៌ងងឹត (Dark Mode)</option>
              <option value="light">ពណ៌ភ្លឺ (Light Mode)</option>
            </select>
          </div>
          <div className="flex flex-col justify-center gap-2 pt-2">
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={notifyBudgetAlerts}
                onChange={(e) => setNotifyBudgetAlerts(e.target.checked)}
              />
              <span>ជូនដំណឹងពេលចំណាយដល់ ៨០% / ៩០% / ១០០%</span>
            </label>
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={notifyBillReminders}
                onChange={(e) => setNotifyBillReminders(e.target.checked)}
              />
              <span>រំលឹកវិក្កយបត្រជិតដល់ថ្ងៃបង់ប្រាក់</span>
            </label>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleDownloadBackup}
              className="min-h-[40px] rounded-xl border border-slate-200 px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 cursor-pointer"
            >
              ទាញយកឯកសារបម្រុង (JSON)
            </button>
            <button
              type="button"
              onClick={async () => {
                await onResetPasswordEmail();
                setFeedback(`បានផ្ញើតំណភ្ជាប់កំណត់ពាក្យសម្ងាត់ឡើងវិញទៅ ${profile.email}។`);
              }}
              className="min-h-[40px] rounded-xl border border-slate-200 px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 cursor-pointer"
            >
              ផ្ញើអ៊ីមែលកំណត់ពាក្យសម្ងាត់ឡើងវិញ
            </button>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="min-h-[42px] rounded-xl bg-teal-700 px-5 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-60 dark:bg-amber-400 dark:text-slate-950 cursor-pointer"
          >
            {saving ? 'កំពុងរក្សាទុក...' : 'រក្សាទុកការកំណត់'}
          </button>
        </div>

        {feedback && (
          <p className="mt-3 text-xs font-medium text-teal-700 dark:text-amber-300">{feedback}</p>
        )}
      </form>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131C31]">
        <div className="flex items-center gap-3">
          <ShieldCheck className="h-5 w-5 text-teal-700 dark:text-amber-300" />
          <div>
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              ការធានាភាពឯកជននៃគណនី
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              បានចូលប្រើដោយគណនី <strong className="font-mono">{profile.email}</strong>។ គណនី ប្រតិបត្តិការ ថវិកា បំណុល និងរូបភាពវិក្កយបត្រទាំងអស់ត្រូវបានរក្សាទុកដាច់ដោយឡែកសម្រាប់តែអ្នកប៉ុណ្ណោះ។
            </p>
          </div>
        </div>
      </div>

      <InstallDistributionView />
    </div>
  );
};
