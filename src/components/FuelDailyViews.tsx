import React, { useMemo, useState } from 'react';
import { AlertTriangle, Fuel, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import {
  convertMinor,
  formatMinorMoney,
  fromMinorUnits,
  FUEL_VEHICLES,
  toMinorUnits,
} from '../lib/money';
import { kmLabel } from '../lib/i18n';
import {
  CurrencyCode,
  FinancialAccount,
  MonthlyBudget,
  Transaction,
} from '../types/finance';

interface FuelViewProps {
  transactions: Transaction[];
  budgets: MonthlyBudget[];
  accounts: FinancialAccount[];
  selectedMonth: string;
  displayCurrency: CurrencyCode;
  onSaveFuelBudget: (limitMinor: number, currency: CurrencyCode, isUnlimited: boolean) => Promise<void>;
  onAddFuelExpense: () => void;
  onEditTx: (tx: Transaction) => void;
  onDeleteTx: (tx: Transaction) => void;
}

export const FuelExpensesView: React.FC<FuelViewProps> = ({
  transactions,
  budgets,
  accounts,
  selectedMonth,
  displayCurrency,
  onSaveFuelBudget,
  onAddFuelExpense,
  onEditTx,
  onDeleteTx,
}) => {
  const fuelBudget = useMemo(
    () => budgets.find((b) => b.month === selectedMonth && b.scope === 'fuel') || null,
    [budgets, selectedMonth]
  );

  const [editingBudget, setEditingBudget] = useState(false);
  const [limitInput, setLimitInput] = useState('30');
  const [budgetCurrency, setBudgetCurrency] = useState<CurrencyCode>(displayCurrency);
  const [isUnlimited, setIsUnlimited] = useState(false);
  const [vehicleFilter, setVehicleFilter] = useState<string>('all');

  const accountMap = useMemo(() => new Map(accounts.map((a) => [a.id, a])), [accounts]);

  const monthFuelTxs = useMemo(() => {
    return transactions.filter(
      (tx) =>
        tx.module === 'fuel' &&
        tx.date.startsWith(selectedMonth) &&
        (vehicleFilter === 'all' || tx.subCategory === vehicleFilter)
    );
  }, [transactions, selectedMonth, vehicleFilter]);

  const effectiveCurrency: CurrencyCode = fuelBudget?.currency || displayCurrency;

  const totalSpentMinor = useMemo(() => {
    return transactions
      .filter((tx) => tx.module === 'fuel' && tx.date.startsWith(selectedMonth))
      .reduce(
        (sum, tx) =>
          sum + convertMinor(tx.amountMinor, tx.currency, effectiveCurrency, tx.exchangeRateUsed),
        0
      );
  }, [transactions, selectedMonth, effectiveCurrency]);

  const vehicleTotals = useMemo(() => {
    const map = new Map<string, number>();
    for (const v of FUEL_VEHICLES) map.set(v, 0);
    for (const tx of transactions) {
      if (tx.module === 'fuel' && tx.date.startsWith(selectedMonth)) {
        const key = tx.subCategory || FUEL_VEHICLES[0];
        const val = convertMinor(tx.amountMinor, tx.currency, effectiveCurrency, tx.exchangeRateUsed);
        map.set(key, (map.get(key) || 0) + val);
      }
    }
    return FUEL_VEHICLES.map((v) => ({ vehicle: v, minor: map.get(v) || 0 }));
  }, [transactions, selectedMonth, effectiveCurrency]);

  const limitMinor = fuelBudget?.limitMinor || 0;
  const remainingMinor = fuelBudget && !fuelBudget.isUnlimited ? limitMinor - totalSpentMinor : 0;
  const pct =
    fuelBudget && !fuelBudget.isUnlimited && limitMinor > 0
      ? Math.round((totalSpentMinor / limitMinor) * 100)
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-[#131C31]">
        <div className="flex items-center gap-4">
          <img
            src="/assets/aistudio/image_6f795263.png"
            alt="ចំណាយថ្លៃសាំង"
            referrerPolicy="no-referrer"
            className="h-14 w-14 shrink-0 rounded-2xl object-cover"
          />
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              កត់ត្រាថ្លៃសាំង (ឡាន និងម៉ូតូ)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              បែងចែកសាំងឡាន និងម៉ូតូដាច់ដោយឡែក · ដកចេញពីថវិកាដែលនៅសល់ដោយស្វ័យប្រវត្តិ
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setLimitInput(
                fuelBudget && !fuelBudget.isUnlimited
                  ? String(fromMinorUnits(fuelBudget.limitMinor, fuelBudget.currency))
                  : '30'
              );
              setBudgetCurrency(fuelBudget?.currency || displayCurrency);
              setIsUnlimited(fuelBudget?.isUnlimited || false);
              setEditingBudget((v) => !v);
            }}
            className="min-h-[42px] rounded-xl border border-slate-200 px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
          >
            កំណត់ថវិកាសាំង
          </button>
          <button
            type="button"
            onClick={onAddFuelExpense}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800 dark:bg-amber-400 dark:text-slate-950 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>បន្ថែមចំណាយសាំង</span>
          </button>
        </div>
      </div>

      {editingBudget && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const minor = isUnlimited ? 0 : toMinorUnits(limitInput, budgetCurrency);
            await onSaveFuelBudget(minor, budgetCurrency, isUnlimited);
            setEditingBudget(false);
          }}
          className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131C31]"
        >
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            ថវិកាថ្លៃសាំងប្រចាំខែ ({selectedMonth})
          </h3>
          <div className="mt-4 flex flex-wrap items-end gap-4">
            <div>
              <label className="block text-xs text-slate-500">ទម្រង់ថវិកា</label>
              <label className="mt-2 inline-flex items-center gap-2 text-sm text-slate-800 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isUnlimited}
                  onChange={(e) => setIsUnlimited(e.target.checked)}
                />
                <span>គ្មានដែនកំណត់ (Unlimited)</span>
              </label>
            </div>
            {!isUnlimited && (
              <>
                <div>
                  <label className="block text-xs text-slate-500">ចំនួនទឹកប្រាក់</label>
                  <input
                    type="number"
                    min="1"
                    step={budgetCurrency === 'KHR' ? '1' : '0.01'}
                    required
                    value={limitInput}
                    onChange={(e) => setLimitInput(e.target.value)}
                    className="mt-1 min-h-[40px] w-36 rounded-xl border border-slate-200 bg-white px-3 font-mono text-sm dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500">រូបិយប័ណ្ណ</label>
                  <select
                    value={budgetCurrency}
                    onChange={(e) => setBudgetCurrency(e.target.value as CurrencyCode)}
                    className="mt-1 min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
                  >
                    <option value="USD">ដុល្លារ ($)</option>
                    <option value="KHR">រៀល (៛)</option>
                  </select>
                </div>
              </>
            )}
            <button
              type="submit"
              className="min-h-[40px] rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800 dark:bg-amber-400 dark:text-slate-950 cursor-pointer"
            >
              រក្សាទុកថវិកា
            </button>
          </div>
        </form>
      )}

      {fuelBudget && !fuelBudget.isUnlimited && pct >= 80 && (
        <div
          className={`flex items-center gap-3 rounded-2xl border p-4 text-xs font-medium ${
            pct >= 100
              ? 'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200'
              : 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200'
          }`}
        >
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>
            {pct >= 100
              ? `ប្រកាសអាសន្ន (១០០%+)៖ ថវិកាសាំងប្រចាំខែបានលើសកំណត់ (${pct}%)។`
              : pct >= 90
                ? `ព្រមាន (៩០%+)៖ ថវិកាសាំងជិតអស់ហើយ (${pct}%)។`
                : `ដំណឹង (៨០%+)៖ ថវិកាសាំងបានប្រើដល់ ${pct}% ហើយ។`}
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131C31]">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            ថវិកាសាំង ({selectedMonth})
          </p>
          <p className="mt-2 font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-white">
            {fuelBudget
              ? fuelBudget.isUnlimited
                ? 'គ្មានដែនកំណត់'
                : formatMinorMoney(limitMinor, effectiveCurrency)
              : 'មិនទាន់កំណត់'}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131C31]">
          <p className="text-xs text-slate-500 dark:text-slate-400">ថវិកាសាំងនៅសល់</p>
          <p
            className={`mt-2 font-mono text-xl font-bold tabular-nums ${
              fuelBudget && !fuelBudget.isUnlimited && remainingMinor < 0
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-emerald-700 dark:text-emerald-400'
            }`}
          >
            {fuelBudget
              ? fuelBudget.isUnlimited
                ? 'គ្មានដែនកំណត់'
                : formatMinorMoney(remainingMinor, effectiveCurrency)
              : formatMinorMoney(-totalSpentMinor, effectiveCurrency)}
          </p>
        </div>
        {vehicleTotals.map((vt) => (
          <div
            key={vt.vehicle}
            className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131C31]"
          >
            <p className="text-xs text-slate-500 dark:text-slate-400">{kmLabel(vt.vehicle)}</p>
            <p className="mt-2 font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-amber-300">
              {formatMinorMoney(vt.minor, effectiveCurrency)}
            </p>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#131C31]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            ប្រវត្តិចំណាយថ្លៃសាំង ({selectedMonth})
          </h3>
          <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-[#0B1220]">
            {['all', ...FUEL_VEHICLES].map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setVehicleFilter(v)}
                className={`min-h-[34px] rounded-lg px-3 text-xs font-medium cursor-pointer ${
                  vehicleFilter === v
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1E293B] dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {v === 'all' ? 'ទាំងអស់' : kmLabel(v)}
              </button>
            ))}
          </div>
        </div>
        {monthFuelTxs.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            <Fuel className="mx-auto mb-2 h-6 w-6 opacity-50" />
            មិនទាន់មានកំណត់ត្រាចាក់សាំងសម្រាប់ {selectedMonth} ទេ។
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {monthFuelTxs.map((tx) => (
              <div key={tx.id} className="flex items-center justify-between gap-4 px-6 py-3.5">
                <div className="flex min-w-0 items-center gap-3">
                  {tx.receiptDataUrl && (
                    <img
                      src={tx.receiptDataUrl}
                      alt="វិក្កយបត្រ"
                      className="h-10 w-10 shrink-0 rounded-lg object-cover"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                      {kmLabel(tx.subCategory || 'Fuel')} · {tx.merchant}
                    </p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {tx.date} · {accountMap.get(tx.accountId)?.name || 'គណនី'}
                      {tx.note ? ` · ${tx.note}` : ''}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono text-sm font-semibold tabular-nums text-rose-600 dark:text-rose-400">
                    -{formatMinorMoney(tx.amountMinor, tx.currency)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onEditTx(tx)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    aria-label="កែប្រែ"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteTx(tx)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:text-rose-600 cursor-pointer"
                    aria-label="លុប"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

interface DailyExpensesViewProps {
  transactions: Transaction[];
  budgets: MonthlyBudget[];
  selectedMonth: string;
  displayCurrency: CurrencyCode;
  onSaveDailyBudget: (limitMinor: number, currency: CurrencyCode, isUnlimited: boolean) => Promise<void>;
  onAddDailyExpense: () => void;
  onAddShoppingExpense: () => void;
  onEditTx: (tx: Transaction) => void;
  onDeleteTx: (tx: Transaction) => void;
}

export const DailyExpensesView: React.FC<DailyExpensesViewProps> = ({
  transactions,
  budgets,
  selectedMonth,
  displayCurrency,
  onSaveDailyBudget,
  onAddDailyExpense,
  onAddShoppingExpense,
  onEditTx,
  onDeleteTx,
}) => {
  const [search, setSearch] = useState('');
  const [editingBudget, setEditingBudget] = useState(false);
  const [limitInput, setLimitInput] = useState('250');
  const [budgetCurrency, setBudgetCurrency] = useState<CurrencyCode>(displayCurrency);
  const [isUnlimited, setIsUnlimited] = useState(false);

  const dailyBudget = useMemo(
    () => budgets.find((b) => b.month === selectedMonth && b.scope === 'daily') || null,
    [budgets, selectedMonth]
  );

  const effCurrency = dailyBudget?.currency || displayCurrency;

  const dailyTxs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (tx.type !== 'expense') return false;
      if (tx.module !== 'daily' && tx.module !== 'shopping') return false;
      if (!tx.date.startsWith(selectedMonth)) return false;
      if (q) {
        const hay = `${tx.merchant} ${tx.category} ${tx.note}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [transactions, selectedMonth, search]);

  const totalSpentMinor = useMemo(
    () =>
      transactions
        .filter(
          (tx) =>
            tx.type === 'expense' &&
            (tx.module === 'daily' || tx.module === 'shopping') &&
            tx.date.startsWith(selectedMonth)
        )
        .reduce(
          (sum, tx) =>
            sum + convertMinor(tx.amountMinor, tx.currency, effCurrency, tx.exchangeRateUsed),
          0
        ),
    [transactions, selectedMonth, effCurrency]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-[#131C31]">
        <div className="flex items-center gap-4">
          <img
            src="/assets/aistudio/image_8af6d310.png"
            alt="ចំណាយប្រចាំថ្ងៃ"
            referrerPolicy="no-referrer"
            className="h-14 w-14 shrink-0 rounded-2xl object-cover"
          />
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              ចំណាយប្រចាំថ្ងៃ និងទិញទំនិញ
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              អាហារ ភេសជ្ជៈ កាហ្វេ ទិញទំនិញ ថ្លៃធ្វើដំណើរ និងរបស់ប្រើប្រាស់ក្នុងផ្ទះ
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setLimitInput(
                dailyBudget && !dailyBudget.isUnlimited
                  ? String(fromMinorUnits(dailyBudget.limitMinor, dailyBudget.currency))
                  : '250'
              );
              setBudgetCurrency(dailyBudget?.currency || displayCurrency);
              setIsUnlimited(dailyBudget?.isUnlimited || false);
              setEditingBudget((v) => !v);
            }}
            className="min-h-[42px] rounded-xl border border-slate-200 px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 cursor-pointer"
          >
            កំណត់ថវិកាប្រចាំថ្ងៃ
          </button>
          <button
            type="button"
            onClick={onAddShoppingExpense}
            className="min-h-[42px] rounded-xl border border-slate-200 px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 cursor-pointer"
          >
            + ទិញទំនិញ
          </button>
          <button
            type="button"
            onClick={onAddDailyExpense}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800 dark:bg-amber-400 dark:text-slate-950 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>បន្ថែមចំណាយប្រចាំថ្ងៃ</span>
          </button>
        </div>
      </div>

      {editingBudget && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const minor = isUnlimited ? 0 : toMinorUnits(limitInput, budgetCurrency);
            await onSaveDailyBudget(minor, budgetCurrency, isUnlimited);
            setEditingBudget(false);
          }}
          className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131C31]"
        >
          <div className="flex flex-wrap items-end gap-4">
            <label className="inline-flex items-center gap-2 text-sm text-slate-800 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={isUnlimited}
                onChange={(e) => setIsUnlimited(e.target.checked)}
              />
              <span>គ្មានដែនកំណត់ (Unlimited)</span>
            </label>
            {!isUnlimited && (
              <>
                <input
                  type="number"
                  min="1"
                  step={budgetCurrency === 'KHR' ? '1' : '0.01'}
                  required
                  value={limitInput}
                  onChange={(e) => setLimitInput(e.target.value)}
                  className="min-h-[40px] w-36 rounded-xl border border-slate-200 bg-white px-3 font-mono text-sm dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
                />
                <select
                  value={budgetCurrency}
                  onChange={(e) => setBudgetCurrency(e.target.value as CurrencyCode)}
                  className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
                >
                  <option value="USD">ដុល្លារ ($)</option>
                  <option value="KHR">រៀល (៛)</option>
                </select>
              </>
            )}
            <button
              type="submit"
              className="min-h-[40px] rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800 dark:bg-amber-400 dark:text-slate-950 cursor-pointer"
            >
              រក្សាទុក
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131C31]">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            ថវិកាប្រចាំថ្ងៃ ({selectedMonth})
          </p>
          <p className="mt-2 font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-white">
            {dailyBudget
              ? dailyBudget.isUnlimited
                ? 'គ្មានដែនកំណត់'
                : formatMinorMoney(dailyBudget.limitMinor, effCurrency)
              : 'មិនទាន់កំណត់'}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131C31]">
          <p className="text-xs text-slate-500 dark:text-slate-400">បានចំណាយក្នុងខែនេះ</p>
          <p className="mt-2 font-mono text-xl font-bold tabular-nums text-rose-600 dark:text-rose-400">
            {formatMinorMoney(totalSpentMinor, effCurrency)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131C31]">
          <p className="text-xs text-slate-500 dark:text-slate-400">ថវិកានៅសល់</p>
          <p className="mt-2 font-mono text-xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
            {dailyBudget
              ? dailyBudget.isUnlimited
                ? 'គ្មានដែនកំណត់'
                : formatMinorMoney(dailyBudget.limitMinor - totalSpentMinor, effCurrency)
              : '—'}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#131C31]">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            ប្រវត្តិចំណាយប្រចាំថ្ងៃ
          </h3>
          <div className="relative w-full max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ស្វែងរក អាហារ កាហ្វេ ទំនិញ..."
              className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs outline-none focus:border-teal-700 dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
            />
          </div>
        </div>
        {dailyTxs.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            មិនទាន់មានចំណាយប្រចាំថ្ងៃសម្រាប់ {selectedMonth} ទេ។
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {dailyTxs.map((tx) => (
              <div key={tx.id} className="flex items-center justify-between gap-4 px-6 py-3.5">
                <div className="flex min-w-0 items-center gap-3">
                  {tx.receiptDataUrl && (
                    <img
                      src={tx.receiptDataUrl}
                      alt="វិក្កយបត្រ"
                      className="h-10 w-10 shrink-0 rounded-lg object-cover"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                      {tx.merchant}
                      {tx.quantity > 1 ? ` (×${tx.quantity})` : ''}
                    </p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {tx.date} · {kmLabel(tx.category)} · {kmLabel(tx.paymentMethod)}
                      {tx.note ? ` · ${tx.note}` : ''}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono text-sm font-semibold tabular-nums text-rose-600 dark:text-rose-400">
                    -{formatMinorMoney(tx.amountMinor, tx.currency)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onEditTx(tx)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    aria-label="កែប្រែ"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteTx(tx)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:text-rose-600 cursor-pointer"
                    aria-label="លុប"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
