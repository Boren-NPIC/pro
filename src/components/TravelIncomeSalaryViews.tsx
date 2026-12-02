import React, { useMemo, useState } from 'react';
import {
  Briefcase,
  Calendar,
  MapPin,
  Pencil,
  Plane,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import {
  convertMinor,
  formatMinorMoney,
  fromMinorUnits,
  getPhnomPenhTodayISO,
  OTHER_INCOME_CATEGORIES,
  toMinorUnits,
  TRAVEL_CATEGORIES,
} from '../lib/money';
import { kmLabel } from '../lib/i18n';
import {
  CurrencyCode,
  FinancialAccount,
  Transaction,
  Trip,
  UserProfile,
} from '../types/finance';

interface TravelViewProps {
  trips: Trip[];
  transactions: Transaction[];
  displayCurrency: CurrencyCode;
  onSaveTrip: (payload: {
    id?: string;
    title: string;
    destination: string;
    startDate: string;
    endDate: string;
    budgetMinor: number;
    currency: CurrencyCode;
    notes: string;
  }) => Promise<void>;
  onDeleteTrip: (tripId: string) => Promise<void>;
  onAddTripExpense: (tripId: string) => void;
  onEditTx: (tx: Transaction) => void;
  onDeleteTx: (tx: Transaction) => void;
}

export const TravelView: React.FC<TravelViewProps> = ({
  trips,
  transactions,
  displayCurrency,
  onSaveTrip,
  onDeleteTrip,
  onAddTripExpense,
  onEditTx,
  onDeleteTx,
}) => {
  const [showForm, setShowForm] = useState(false);
  const [editingTrip, setEditingTrip] = useState<Trip | null>(null);
  const [title, setTitle] = useState('');
  const [destination, setDestination] = useState('');
  const [startDate, setStartDate] = useState(getPhnomPenhTodayISO());
  const [endDate, setEndDate] = useState(getPhnomPenhTodayISO());
  const [budgetStr, setBudgetStr] = useState('250');
  const [currency, setCurrency] = useState<CurrencyCode>(displayCurrency);
  const [notes, setNotes] = useState('');
  const [selectedTripId, setSelectedTripId] = useState<string>('all');

  const openCreate = () => {
    setEditingTrip(null);
    setTitle('');
    setDestination('');
    setStartDate(getPhnomPenhTodayISO());
    setEndDate(getPhnomPenhTodayISO());
    setBudgetStr('250');
    setCurrency(displayCurrency);
    setNotes('');
    setShowForm(true);
  };

  const openEdit = (trip: Trip) => {
    setEditingTrip(trip);
    setTitle(trip.title);
    setDestination(trip.destination);
    setStartDate(trip.startDate);
    setEndDate(trip.endDate);
    setBudgetStr(String(fromMinorUnits(trip.budgetMinor, trip.currency)));
    setCurrency(trip.currency);
    setNotes(trip.notes);
    setShowForm(true);
  };

  const travelTxs = useMemo(
    () => transactions.filter((tx) => tx.module === 'travel' && tx.type === 'expense'),
    [transactions]
  );

  const tripStats = useMemo(() => {
    const stats = new Map<string, { spentMinor: number; byCategory: Record<string, number> }>();
    for (const trip of trips) {
      stats.set(trip.id, { spentMinor: 0, byCategory: {} });
    }
    for (const tx of travelTxs) {
      if (!tx.tripId || !stats.has(tx.tripId)) continue;
      const trip = trips.find((t) => t.id === tx.tripId);
      if (!trip) continue;
      const val = convertMinor(tx.amountMinor, tx.currency, trip.currency, tx.exchangeRateUsed);
      const entry = stats.get(tx.tripId)!;
      entry.spentMinor += val;
      entry.byCategory[tx.category] = (entry.byCategory[tx.category] || 0) + val;
    }
    return stats;
  }, [trips, travelTxs]);

  const filteredTravelTxs = useMemo(() => {
    if (selectedTripId === 'all') return travelTxs;
    return travelTxs.filter((tx) => tx.tripId === selectedTripId);
  }, [travelTxs, selectedTripId]);

  const tripNameMap = useMemo(() => new Map(trips.map((tr) => [tr.id, tr.title])), [trips]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-[#131C31]">
        <div className="flex items-center gap-4">
          <img
            src="/assets/aistudio/image_94333632.png"
            alt="ចំណាយដើរលេង"
            referrerPolicy="no-referrer"
            className="h-14 w-14 shrink-0 rounded-2xl object-cover"
          />
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              ចំណាយដើរលេង និងកម្សាន្ត
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              បង្កើតគម្រោងដំណើរកម្សាន្ត កំណត់ថវិកា និងតាមដានថ្លៃធ្វើដំណើរ សណ្ឋាគារ អាហារ និងសំបុត្រ
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openCreate}
            className="min-h-[42px] rounded-xl border border-slate-200 px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
          >
            + គម្រោងដើរលេងថ្មី
          </button>
          <button
            type="button"
            onClick={() =>
              onAddTripExpense(selectedTripId !== 'all' ? selectedTripId : trips[0]?.id || '')
            }
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800 dark:bg-amber-400 dark:text-slate-950 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>បន្ថែមចំណាយដើរលេង</span>
          </button>
        </div>
      </div>

      {showForm && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await onSaveTrip({
              id: editingTrip?.id,
              title: title.trim(),
              destination: destination.trim(),
              startDate,
              endDate,
              budgetMinor: toMinorUnits(budgetStr || '0', currency),
              currency,
              notes: notes.trim(),
            });
            setShowForm(false);
          }}
          className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131C31]"
        >
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            {editingTrip ? 'កែប្រែគម្រោងដើរលេង' : 'បង្កើតគម្រោងដើរលេងថ្មី'}
          </h3>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-xs text-slate-500">ឈ្មោះគម្រោង</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="ដើរលេងកំពតចុងសប្តាហ៍"
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500">គោលដៅ / ខេត្ត</label>
              <input
                type="text"
                required
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="កំពត / សៀមរាប"
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500">ថ្ងៃចាប់ផ្តើម</label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 font-mono text-sm dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500">ថ្ងៃបញ្ចប់</label>
              <input
                type="date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 font-mono text-sm dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500">ថវិកាគ្រោងទុក</label>
              <input
                type="number"
                min="0"
                step={currency === 'KHR' ? '1' : '0.01'}
                required
                value={budgetStr}
                onChange={(e) => setBudgetStr(e.target.value)}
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
            <div className="sm:col-span-2">
              <label className="block text-xs text-slate-500">កំណត់ចំណាំ</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="កក់សណ្ឋាគារ និងថ្លៃធ្វើដំណើរ..."
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
              />
            </div>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="min-h-[40px] rounded-xl border border-slate-200 px-4 text-xs font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
            >
              បោះបង់
            </button>
            <button
              type="submit"
              className="min-h-[40px] rounded-xl bg-teal-700 px-5 text-xs font-semibold text-white hover:bg-teal-800 dark:bg-amber-400 dark:text-slate-950 cursor-pointer"
            >
              រក្សាទុកគម្រោង
            </button>
          </div>
        </form>
      )}

      {trips.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-[#131C31] dark:text-slate-400">
          <Plane className="mx-auto mb-2 h-6 w-6 opacity-50" />
          មិនទាន់មានគម្រោងដើរលេងនៅឡើយទេ។ សូមបង្កើតគម្រោងថ្មីដើម្បីតាមដានការចំណាយ។
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {trips.map((trip) => {
            const st = tripStats.get(trip.id) || { spentMinor: 0, byCategory: {} };
            const remaining = trip.budgetMinor - st.spentMinor;
            const pct =
              trip.budgetMinor > 0 ? Math.round((st.spentMinor / trip.budgetMinor) * 100) : 0;

            return (
              <div
                key={trip.id}
                className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131C31]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                      {trip.title}
                    </h3>
                    <p className="mt-0.5 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        {trip.destination}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono">
                        <Calendar className="h-3.5 w-3.5" />
                        {trip.startDate} → {trip.endDate}
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(trip)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      aria-label="កែប្រែគម្រោង"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDeleteTrip(trip.id)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:text-rose-600 cursor-pointer"
                      aria-label="លុបគម្រោង"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-2 rounded-xl bg-slate-50 p-3 sm:grid-cols-3 sm:gap-3 dark:bg-[#0B1220]">
                  <div className="flex items-center justify-between sm:block">
                    <p className="text-[11px] text-slate-500">ថវិកា</p>
                    <p className="font-mono text-sm font-bold tabular-nums text-slate-900 dark:text-white">
                      {formatMinorMoney(trip.budgetMinor, trip.currency)}
                    </p>
                  </div>
                  <div className="flex items-center justify-between sm:block">
                    <p className="text-[11px] text-slate-500">ចំណាយ ({pct}%)</p>
                    <p className="font-mono text-sm font-bold tabular-nums text-rose-600 dark:text-rose-400">
                      {formatMinorMoney(st.spentMinor, trip.currency)}
                    </p>
                  </div>
                  <div className="flex items-center justify-between sm:block">
                    <p className="text-[11px] text-slate-500">នៅសល់</p>
                    <p
                      className={`font-mono text-sm font-bold tabular-nums ${
                        remaining < 0
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      {formatMinorMoney(remaining, trip.currency)}
                    </p>
                  </div>
                </div>

                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className={`h-full rounded-full ${
                      pct >= 100 ? 'bg-rose-600' : pct >= 80 ? 'bg-amber-500' : 'bg-teal-600'
                    }`}
                    style={{ width: `${Math.min(100, Math.max(3, pct))}%` }}
                  />
                </div>

                <div className="mt-4 grid grid-cols-1 gap-2 text-xs min-[420px]:grid-cols-2 sm:grid-cols-3">
                  {TRAVEL_CATEGORIES.map((cat) => (
                    <div
                      key={cat}
                      className="flex min-w-0 items-center justify-between gap-2 rounded-lg border border-slate-100 px-2.5 py-1.5 dark:border-slate-800"
                    >
                      <span className="truncate text-slate-600 dark:text-slate-400">{kmLabel(cat)}</span>
                      <span className="shrink-0 font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-200">
                        {formatMinorMoney(st.byCategory[cat] || 0, trip.currency)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex justify-end">
                  <button
                    type="button"
                    onClick={() => onAddTripExpense(trip.id)}
                    className="text-xs font-semibold text-teal-700 hover:underline dark:text-amber-300 cursor-pointer"
                  >
                    + កត់ត្រាចំណាយសម្រាប់ {trip.title}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#131C31]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            បញ្ជីចំណាយដើរលេង និងកម្សាន្ត
          </h3>
          <select
            value={selectedTripId}
            onChange={(e) => setSelectedTripId(e.target.value)}
            className="min-h-[38px] rounded-xl border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
          >
            <option value="all">គ្រប់ដំណើរកម្សាន្តទាំងអស់</option>
            {trips.map((tr) => (
              <option key={tr.id} value={tr.id}>
                {tr.title}
              </option>
            ))}
          </select>
        </div>
        {filteredTravelTxs.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            មិនទាន់មានចំណាយដើរលេងនៅឡើយទេ។
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredTravelTxs.map((tx) => (
              <div key={tx.id} className="flex items-center justify-between gap-4 px-6 py-3.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                    {tx.merchant}
                  </p>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                    {tx.date} · {kmLabel(tx.category)}
                    {tx.tripId ? ` · ${tripNameMap.get(tx.tripId) || 'គម្រោង'}` : ''}
                    {tx.note ? ` · ${tx.note}` : ''}
                  </p>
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

interface OtherIncomeViewProps {
  transactions: Transaction[];
  selectedMonth: string;
  displayCurrency: CurrencyCode;
  onAddIncome: () => void;
  onEditTx: (tx: Transaction) => void;
  onDeleteTx: (tx: Transaction) => void;
}

export const OtherIncomeView: React.FC<OtherIncomeViewProps> = ({
  transactions,
  selectedMonth,
  displayCurrency,
  onAddIncome,
  onEditTx,
  onDeleteTx,
}) => {
  const [catFilter, setCatFilter] = useState('all');

  const incomeTxs = useMemo(
    () =>
      transactions.filter(
        (tx) =>
          tx.type === 'income' &&
          tx.module !== 'salary' &&
          (catFilter === 'all' || tx.category === catFilter)
      ),
    [transactions, catFilter]
  );

  const monthTotalMinor = useMemo(
    () =>
      transactions
        .filter(
          (tx) =>
            tx.type === 'income' && tx.module !== 'salary' && tx.date.startsWith(selectedMonth)
        )
        .reduce(
          (sum, tx) =>
            sum + convertMinor(tx.amountMinor, tx.currency, displayCurrency, tx.exchangeRateUsed),
          0
        ),
    [transactions, selectedMonth, displayCurrency]
  );

  const allTimeMinor = useMemo(
    () =>
      transactions
        .filter((tx) => tx.type === 'income' && tx.module !== 'salary')
        .reduce(
          (sum, tx) =>
            sum + convertMinor(tx.amountMinor, tx.currency, displayCurrency, tx.exchangeRateUsed),
          0
        ),
    [transactions, displayCurrency]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-[#131C31]">
        <div className="flex items-center gap-4">
          <img
            src="/assets/aistudio/image_b157aa61.png"
            alt="ចំណូលបន្ថែម"
            referrerPolicy="no-referrer"
            className="h-14 w-14 shrink-0 rounded-2xl object-cover"
          />
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              ចំណូលបន្ថែម
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              ចំណូលពីការលក់ កម្រៃជើងសារ ការងារក្រៅម៉ោង អនឡាញ ការវិនិយោគ និងអំណោយ
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onAddIncome}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800 dark:bg-amber-400 dark:text-slate-950 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>បន្ថែមចំណូលផ្សេងៗ</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131C31]">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            ចំណូលបន្ថែម ({selectedMonth})
          </p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
            +{formatMinorMoney(monthTotalMinor, displayCurrency)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131C31]">
          <p className="text-xs text-slate-500 dark:text-slate-400">ចំណូលបន្ថែមសរុបទាំងអស់</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            +{formatMinorMoney(allTimeMinor, displayCurrency)}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#131C31]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            ប្រវត្តិចំណូលបន្ថែម
          </h3>
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="min-h-[38px] rounded-xl border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
          >
            <option value="all">គ្រប់ប្រភពចំណូលទាំងអស់</option>
            {OTHER_INCOME_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {kmLabel(c)}
              </option>
            ))}
          </select>
        </div>
        {incomeTxs.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            មិនទាន់មានចំណូលបន្ថែមកត់ត្រាទុកទេ។
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {incomeTxs.map((tx) => (
              <div key={tx.id} className="flex items-center justify-between gap-4 px-6 py-3.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                    {tx.merchant}
                  </p>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                    {tx.date} · {kmLabel(tx.category)} · {kmLabel(tx.paymentMethod)}
                    {tx.note ? ` · ${tx.note}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono text-sm font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                    +{formatMinorMoney(tx.amountMinor, tx.currency)}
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

interface SalaryViewProps {
  profile: UserProfile;
  accounts: FinancialAccount[];
  transactions: Transaction[];
  selectedMonth: string;
  onUpdateSalarySettings: (payload: {
    salaryAmountMinor: number;
    salaryCurrency: CurrencyCode;
    salaryDay: number;
    autoGenerateSalary: boolean;
  }) => Promise<void>;
  onGenerateSalaryNow: (account: FinancialAccount) => Promise<boolean>;
  onEditTx: (tx: Transaction) => void;
  onDeleteTx: (tx: Transaction) => void;
}

export const SalaryView: React.FC<SalaryViewProps> = ({
  profile,
  accounts,
  transactions,
  selectedMonth,
  onUpdateSalarySettings,
  onGenerateSalaryNow,
  onEditTx,
  onDeleteTx,
}) => {
  const [amountStr, setAmountStr] = useState(
    String(fromMinorUnits(profile.salaryAmountMinor, profile.salaryCurrency))
  );
  const [salaryCurrency, setSalaryCurrency] = useState<CurrencyCode>(profile.salaryCurrency);
  const [salaryDay, setSalaryDay] = useState(String(profile.salaryDay || 1));
  const [autoGen, setAutoGen] = useState(profile.autoGenerateSalary);
  const [targetAccountId, setTargetAccountId] = useState(accounts[0]?.id || '');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const salaryTxs = useMemo(
    () => transactions.filter((tx) => tx.module === 'salary' && tx.type === 'income'),
    [transactions]
  );

  const currentYear = selectedMonth.slice(0, 4);
  const yearlyTotalMinor = useMemo(
    () =>
      salaryTxs
        .filter((tx) => tx.date.startsWith(currentYear))
        .reduce(
          (sum, tx) =>
            sum +
            convertMinor(tx.amountMinor, tx.currency, profile.currency, tx.exchangeRateUsed),
          0
        ),
    [salaryTxs, currentYear, profile.currency]
  );

  const hasCurrentMonthSalary = salaryTxs.some(
    (tx) => tx.id === `sal_${selectedMonth}` || tx.date.startsWith(selectedMonth)
  );

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      await onUpdateSalarySettings({
        salaryAmountMinor: Math.max(0, toMinorUnits(amountStr || '0', salaryCurrency)),
        salaryCurrency,
        salaryDay: Math.min(31, Math.max(1, parseInt(salaryDay, 10) || 1)),
        autoGenerateSalary: autoGen,
      });
      setMessage('បានរក្សាទុកការកំណត់ប្រាក់ខែដោយជោគជ័យ។');
    } finally {
      setSaving(false);
    }
  };

  const handleGenerateNow = async () => {
    const acc = accounts.find((a) => a.id === targetAccountId) || accounts[0];
    if (!acc) {
      setMessage('សូមបង្កើតកាបូបលុយ ឬគណនីជាមុនសិនដើម្បីទទួលប្រាក់ខែ។');
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      const created = await onGenerateSalaryNow(acc);
      setMessage(
        created
          ? `បានកត់ត្រាប្រាក់ខែសម្រាប់ ${selectedMonth} រួចរាល់។`
          : `ប្រាក់ខែសម្រាប់ ${selectedMonth} មានរួចហើយ (ការពារកុំឱ្យស្ទួន)។`
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-[#131C31]">
        <div className="flex items-center gap-4">
          <img
            src="/assets/aistudio/image_8f373462.png"
            alt="ប្រាក់ខែប្រចាំខែ"
            referrerPolicy="no-referrer"
            className="h-14 w-14 shrink-0 rounded-2xl object-cover"
          />
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              ប្រាក់ខែប្រចាំខែ
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              កំណត់ថ្ងៃទទួលប្រាក់ខែ បង្កើតប្រាក់ខែប្រចាំខែដោយស្វ័យប្រវត្តិ (មិនស្ទួន) និងមើលប្រវត្តិប្រាក់ខែ
            </p>
          </div>
        </div>
        <div className="rounded-xl bg-slate-50 px-4 py-2.5 text-right dark:bg-[#0B1220]">
          <p className="text-[11px] text-slate-500">ប្រាក់ខែសរុបឆ្នាំ {currentYear}</p>
          <p className="font-mono text-lg font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
            {formatMinorMoney(yearlyTotalMinor, profile.currency)}
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSaveConfig}
        className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131C31]"
      >
        <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
          កំណត់ប្រាក់ខែប្រចាំខែស្វ័យប្រវត្តិ
        </h3>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-xs text-slate-500">ចំនួនប្រាក់ខែ</label>
            <input
              type="number"
              min="0"
              step={salaryCurrency === 'KHR' ? '1' : '0.01'}
              value={amountStr}
              onChange={(e) => setAmountStr(e.target.value)}
              className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 font-mono text-sm dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-500">រូបិយប័ណ្ណ</label>
            <select
              value={salaryCurrency}
              onChange={(e) => setSalaryCurrency(e.target.value as CurrencyCode)}
              className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
            >
              <option value="USD">ដុល្លារ ($)</option>
              <option value="KHR">រៀល (៛)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-500">ថ្ងៃបើកប្រាក់ខែ (១ - ៣១)</label>
            <input
              type="number"
              min="1"
              max="31"
              value={salaryDay}
              onChange={(e) => setSalaryDay(e.target.value)}
              className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 font-mono text-sm dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-500">ដាក់ចូលគណនី</label>
            <select
              value={targetAccountId || accounts[0]?.id || ''}
              onChange={(e) => setTargetAccountId(e.target.value)}
              className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
            >
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4 dark:border-slate-800">
          <label className="inline-flex items-center gap-2 text-sm text-slate-800 dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={autoGen}
              onChange={(e) => setAutoGen(e.target.checked)}
            />
            <span>កត់ត្រាប្រាក់ខែស្វ័យប្រវត្តិដល់ថ្ងៃបើកប្រាក់ខែ (មិនស្ទួន)</span>
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={saving || hasCurrentMonthSalary || accounts.length === 0}
              onClick={() => void handleGenerateNow()}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>
                {hasCurrentMonthSalary
                  ? `បានកត់ត្រាសម្រាប់ ${selectedMonth} រួចហើយ`
                  : `កត់ត្រាប្រាក់ខែ ${selectedMonth} ឥឡូវនេះ`}
              </span>
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[40px] rounded-xl bg-teal-700 px-5 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-60 dark:bg-amber-400 dark:text-slate-950 cursor-pointer"
            >
              រក្សាទុកការកំណត់
            </button>
          </div>
        </div>
        {message && (
          <p className="mt-3 text-xs font-medium text-teal-700 dark:text-amber-300">{message}</p>
        )}
      </form>

      <div className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#131C31]">
        <div className="border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            ប្រវត្តិប្រាក់ខែពីខែមុនៗ
          </h3>
        </div>
        {salaryTxs.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            <Briefcase className="mx-auto mb-2 h-6 w-6 opacity-50" />
            មិនទាន់មានកំណត់ត្រាប្រាក់ខែនៅឡើយទេ។ សូមកំណត់ខាងលើ រួចចុចកត់ត្រា។
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {salaryTxs.map((tx) => (
              <div key={tx.id} className="flex items-center justify-between gap-4 px-6 py-3.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                    {kmLabel(tx.merchant)}
                  </p>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                    {tx.date} · {kmLabel(tx.paymentMethod)}
                    {tx.note ? ` · ${tx.note}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono text-sm font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                    +{formatMinorMoney(tx.amountMinor, tx.currency)}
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
