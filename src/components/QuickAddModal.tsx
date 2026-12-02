import React, { useEffect, useState } from 'react';
import { Camera, Wallet, X } from 'lucide-react';
import {
  compressReceiptImage,
  DAILY_CATEGORIES,
  fromMinorUnits,
  FUEL_VEHICLES,
  getPhnomPenhTodayISO,
  OTHER_INCOME_CATEGORIES,
  PAYMENT_METHODS,
  toMinorUnits,
  TRAVEL_CATEGORIES,
} from '../lib/money';
import { kmLabel } from '../lib/i18n';
import {
  CurrencyCode,
  FinancialAccount,
  Transaction,
  TransactionModule,
  TransactionType,
  Trip,
} from '../types/finance';

interface QuickAddModalProps {
  open: boolean;
  accounts: FinancialAccount[];
  trips: Trip[];
  defaultModule?: TransactionModule;
  defaultTripId?: string;
  editingTx: Transaction | null;
  defaultCurrency: CurrencyCode;
  exchangeRate: number;
  onClose: () => void;
  onCreateQuickWallet?: () => Promise<void>;
  onSave: (payload: {
    accountId: string;
    toAccountId?: string;
    type: TransactionType;
    module: TransactionModule;
    category: string;
    subCategory: string;
    amountMinor: number;
    currency: CurrencyCode;
    exchangeRateUsed: number;
    date: string;
    merchant: string;
    note: string;
    paymentMethod: string;
    quantity: number;
    receiptDataUrl: string;
    tripId: string;
  }) => Promise<void>;
}

export const QuickAddModal: React.FC<QuickAddModalProps> = ({
  open,
  accounts,
  trips,
  defaultModule = 'daily',
  defaultTripId = '',
  editingTx,
  defaultCurrency,
  exchangeRate,
  onClose,
  onCreateQuickWallet,
  onSave,
}) => {
  const [type, setType] = useState<TransactionType>('expense');
  const [module, setModule] = useState<TransactionModule>('daily');
  const [accountId, setAccountId] = useState('');
  const [toAccountId, setToAccountId] = useState('');
  const [category, setCategory] = useState('Food');
  const [subCategory, setSubCategory] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>('USD');
  const [date, setDate] = useState(getPhnomPenhTodayISO());
  const [merchant, setMerchant] = useState('');
  const [note, setNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [quantity, setQuantity] = useState('1');
  const [tripId, setTripId] = useState('');
  const [receiptDataUrl, setReceiptDataUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [creatingWallet, setCreatingWallet] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingTx) {
      setType(editingTx.type);
      setModule(editingTx.module);
      setAccountId(editingTx.accountId);
      setToAccountId(editingTx.toAccountId || '');
      setCategory(editingTx.category);
      setSubCategory(editingTx.subCategory || '');
      setAmountStr(String(fromMinorUnits(editingTx.amountMinor, editingTx.currency)));
      setCurrency(editingTx.currency);
      setDate(editingTx.date);
      setMerchant(editingTx.merchant);
      setNote(editingTx.note || '');
      setPaymentMethod(editingTx.paymentMethod || 'Cash');
      setQuantity(String(editingTx.quantity || 1));
      setTripId(editingTx.tripId || '');
      setReceiptDataUrl(editingTx.receiptDataUrl || '');
    } else {
      const initModule = defaultModule || 'daily';
      const initType: TransactionType =
        initModule === 'other_income' || initModule === 'salary'
          ? 'income'
          : initModule === 'savings'
            ? 'transfer'
            : 'expense';
      setType(initType);
      setModule(initModule);
      setAccountId(accounts[0]?.id || '');
      setToAccountId(accounts[1]?.id || accounts[0]?.id || '');
      setCurrency(defaultCurrency);
      setDate(getPhnomPenhTodayISO());
      setAmountStr('');
      setMerchant(initModule === 'fuel' ? 'ស្ថានីយ៍ប្រេងឥន្ធនៈ' : '');
      setNote('');
      setPaymentMethod('Cash');
      setQuantity('1');
      setTripId(defaultTripId || trips[0]?.id || '');
      setReceiptDataUrl('');

      if (initModule === 'fuel') {
        setCategory('Fuel');
        setSubCategory(FUEL_VEHICLES[0]);
      } else if (initModule === 'travel') {
        setCategory(TRAVEL_CATEGORIES[0]);
        setSubCategory('');
      } else if (initModule === 'shopping') {
        setCategory('Shopping');
        setSubCategory('');
      } else if (initModule === 'other_income') {
        setCategory(OTHER_INCOME_CATEGORIES[0]);
        setSubCategory('');
      } else {
        setCategory(DAILY_CATEGORIES[0]);
        setSubCategory('');
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editingTx, defaultModule, defaultTripId, defaultCurrency]);

  useEffect(() => {
    if (!open || accounts.length === 0) return;
    if (!accountId || !accounts.some((a) => a.id === accountId)) {
      setAccountId(accounts[0].id);
    }
    if (!toAccountId || !accounts.some((a) => a.id === toAccountId)) {
      setToAccountId(accounts[1]?.id || accounts[0].id);
    }
  }, [open, accountId, toAccountId, accounts]);

  if (!open) return null;

  const handleTypeChange = (next: TransactionType) => {
    setType(next);
    if (next === 'income') {
      setModule('other_income');
      setCategory(OTHER_INCOME_CATEGORIES[0]);
    } else if (next === 'transfer') {
      setModule('general');
      setCategory('Account Transfer');
    } else {
      setModule('daily');
      setCategory(DAILY_CATEGORIES[0]);
    }
  };

  const handleModuleChange = (next: TransactionModule) => {
    setModule(next);
    if (next === 'fuel') {
      setType('expense');
      setCategory('Fuel');
      setSubCategory(FUEL_VEHICLES[0]);
      if (!merchant) setMerchant('ស្ថានីយ៍ប្រេងឥន្ធនៈ');
    } else if (next === 'daily') {
      setType('expense');
      setCategory(DAILY_CATEGORIES[0]);
    } else if (next === 'shopping') {
      setType('expense');
      setCategory('Shopping');
    } else if (next === 'travel') {
      setType('expense');
      setCategory(TRAVEL_CATEGORIES[0]);
      if (!tripId && trips[0]) setTripId(trips[0].id);
    } else if (next === 'other_income') {
      setType('income');
      setCategory(OTHER_INCOME_CATEGORIES[0]);
    }
  };

  const handleReceiptUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressReceiptImage(file);
      setReceiptDataUrl(compressed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'មិនអាចអានរូបភាពវិក្កយបត្របានទេ។');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountId) {
      setError('សូមបង្កើតកាបូបលុយ ឬគណនីធនាគារជាមុនសិន។');
      return;
    }
    const minor = toMinorUnits(amountStr, currency);
    if (minor <= 0) {
      setError('ចំនួនទឹកប្រាក់ត្រូវតែធំជាង ០។');
      return;
    }
    if (saving) return;

    const finalCategory = category.trim() || (type === 'transfer' ? 'Account Transfer' : 'Other Expenses');

    setSaving(true);
    setError(null);
    try {
      await onSave({
        accountId,
        toAccountId: type === 'transfer' ? toAccountId : '',
        type,
        module,
        category: finalCategory,
        subCategory: subCategory.trim(),
        amountMinor: minor,
        currency,
        exchangeRateUsed: editingTx?.exchangeRateUsed || exchangeRate || 4050,
        date,
        merchant: merchant.trim() || kmLabel(finalCategory),
        note: note.trim(),
        paymentMethod,
        quantity: Math.max(1, parseInt(quantity, 10) || 1),
        receiptDataUrl,
        tripId: module === 'travel' ? tripId : '',
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'មិនអាចរក្សាទុកប្រតិបត្តិការបានទេ។');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/70 p-0 sm:p-4 backdrop-blur-xs">
      <div className="pb-safe modal-sheet-scroll w-full max-w-xl overflow-y-auto rounded-t-3xl sm:rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-2xl dark:border-slate-800 dark:bg-[#131C31]">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-300 dark:bg-slate-700 sm:hidden" />
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            {editingTx ? 'កែប្រែប្រតិបត្តិការ' : 'កត់ត្រាប្រតិបត្តិការរហ័ស'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="បិទ"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {accounts.length === 0 && (
          <div className="mt-4 flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900 sm:flex-row sm:items-center sm:justify-between dark:border-amber-500/40 dark:bg-amber-950/30 dark:text-amber-200">
            <span>អ្នកមិនទាន់មានកាបូបលុយ ឬគណនីធនាគារនៅឡើយទេ។</span>
            {onCreateQuickWallet && (
              <button
                type="button"
                disabled={creatingWallet}
                onClick={async () => {
                  setCreatingWallet(true);
                  setError(null);
                  try {
                    await onCreateQuickWallet();
                  } catch (err) {
                    setError(err instanceof Error ? err.message : 'មិនអាចបង្កើតកាបូបលុយបានទេ។');
                  } finally {
                    setCreatingWallet(false);
                  }
                }}
                className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-1.5 text-center text-xs font-semibold text-white hover:bg-teal-800 dark:bg-amber-400 dark:text-slate-950 cursor-pointer shrink-0"
              >
                <Wallet className="h-3.5 w-3.5" />
                <span>{creatingWallet ? 'កំពុងបង្កើត...' : 'បង្កើតកាបូបលុយសុទ្ធ ($0)'}</span>
              </button>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Step 1: Income / Expense / Transfer */}
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-[#0B1220]">
            {(['expense', 'income', 'transfer'] as const).map((tOpt) => (
              <button
                key={tOpt}
                type="button"
                onClick={() => handleTypeChange(tOpt)}
                className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  type === tOpt
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1E293B] dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {tOpt === 'expense' ? 'ចំណាយ' : tOpt === 'income' ? 'ចំណូល' : 'ផ្ទេរប្រាក់'}
              </button>
            ))}
          </div>

          {/* Module & Category */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {type === 'expense' && (
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  ផ្នែកចំណាយ
                </label>
                <select
                  value={module}
                  onChange={(e) => handleModuleChange(e.target.value as TransactionModule)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-teal-700 dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
                >
                  <option value="daily">ចំណាយប្រចាំថ្ងៃ</option>
                  <option value="fuel">ចំណាយថ្លៃសាំង</option>
                  <option value="shopping">ទិញទំនិញ</option>
                  <option value="travel">ចំណាយដើរលេង និងកម្សាន្ត</option>
                </select>
              </div>
            )}

            <div className={type !== 'expense' ? 'sm:col-span-2' : ''}>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                {module === 'fuel' ? 'ប្រភេទយានយន្ត' : 'ប្រភេទ'}
              </label>
              {module === 'fuel' ? (
                <select
                  value={subCategory || FUEL_VEHICLES[0]}
                  onChange={(e) => setSubCategory(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-teal-700 dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
                >
                  {FUEL_VEHICLES.map((v) => (
                    <option key={v} value={v}>
                      {kmLabel(v)}
                    </option>
                  ))}
                </select>
              ) : type === 'income' ? (
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-teal-700 dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
                >
                  {OTHER_INCOME_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {kmLabel(c)}
                    </option>
                  ))}
                </select>
              ) : module === 'travel' ? (
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-teal-700 dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
                >
                  {TRAVEL_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {kmLabel(c)}
                    </option>
                  ))}
                </select>
              ) : type === 'transfer' ? (
                <input
                  type="text"
                  value={category === 'Account Transfer' ? 'ផ្ទេរប្រាក់រវាងគណនី' : category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-teal-700 dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
                />
              ) : (
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-teal-700 dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
                >
                  {DAILY_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {kmLabel(c)}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {module === 'travel' && (
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                គម្រោងដំណើរកម្សាន្ត / កម្មវិធី
              </label>
              <select
                value={tripId}
                onChange={(e) => setTripId(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-teal-700 dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
              >
                <option value="">ដំណើរកម្សាន្តទូទៅ</option>
                {trips.map((tr) => (
                  <option key={tr.id} value={tr.id}>
                    {tr.title} ({tr.destination})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Amount + Currency + Date */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                ចំនួនទឹកប្រាក់
              </label>
              <input
                type="number"
                step={currency === 'KHR' ? '1' : '0.01'}
                min={currency === 'KHR' ? '1' : '0.01'}
                required
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                placeholder={currency === 'KHR' ? '៨០០០' : '២.០០'}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 font-mono text-sm text-slate-900 outline-none focus:border-teal-700 dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                រូបិយប័ណ្ណ
              </label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-teal-700 dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
              >
                <option value="USD">ដុល្លារ ($)</option>
                <option value="KHR">រៀល (៛)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                កាលបរិច្ឆេទ (ភ្នំពេញ)
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 outline-none focus:border-teal-700 dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
              />
            </div>
          </div>

          {/* Account + Payment Method */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                {type === 'transfer' ? 'ពីគណនី' : 'គណនី'}
              </label>
              <select
                required
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-teal-700 dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
              >
                {accounts.length === 0 ? (
                  <option value="">មិនទាន់មានគណនី</option>
                ) : (
                  accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name}
                    </option>
                  ))
                )}
              </select>
            </div>
            {type === 'transfer' ? (
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  ទៅគណនី
                </label>
                <select
                  required
                  value={toAccountId}
                  onChange={(e) => setToAccountId(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-teal-700 dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
                >
                  {accounts.length === 0 ? (
                    <option value="">មិនទាន់មានគណនី</option>
                  ) : (
                    accounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.name}
                      </option>
                    ))
                  )}
                </select>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  វិធីសាស្ត្រទូទាត់
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-teal-700 dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
                >
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {kmLabel(m)}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Merchant / Product + Quantity */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className={module === 'shopping' ? 'sm:col-span-2' : 'sm:col-span-3'}>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                {module === 'shopping' ? 'ឈ្មោះទំនិញ / ហាង' : 'ការពិពណ៌នា / ហាង'}
              </label>
              <input
                type="text"
                required
                maxLength={100}
                value={merchant}
                onChange={(e) => setMerchant(e.target.value)}
                placeholder={
                  module === 'fuel'
                    ? 'តេលា / Total / PTT'
                    : module === 'shopping'
                      ? 'ឈ្មោះទំនិញ'
                      : 'ហាងកាហ្វេ អតិថិជន ផ្សារទំនើប...'
                }
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-teal-700 dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
              />
            </div>
            {module === 'shopping' && (
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  បរិមាណ
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 font-mono text-sm text-slate-900 outline-none focus:border-teal-700 dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              កំណត់ចំណាំ (ស្រេចចិត្ត)
            </label>
            <input
              type="text"
              maxLength={400}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="កំណត់ចំណាំបន្ថែម..."
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-teal-700 dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
            />
          </div>

          {type === 'expense' && (
            <div className="flex items-center justify-between gap-4 rounded-xl border border-dashed border-slate-300 p-3 dark:border-slate-700">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
                <Camera className="h-4 w-4 text-teal-700 dark:text-amber-300" />
                <span>{receiptDataUrl ? 'ប្តូររូបភាពវិក្កយបត្រ' : 'ភ្ជាប់រូបភាពវិក្កយបត្រ (ស្រេចចិត្ត)'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleReceiptUpload}
                  className="hidden"
                />
              </label>
              {receiptDataUrl && (
                <div className="flex items-center gap-2">
                  <img
                    src={receiptDataUrl}
                    alt="រូបភាពវិក្កយបត្រ"
                    className="h-10 w-10 rounded-lg object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setReceiptDataUrl('')}
                    className="text-xs text-red-600 hover:underline cursor-pointer"
                  >
                    ដកចេញ
                  </button>
                </div>
              )}
            </div>
          )}

          {error && (
            <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
            >
              បោះបង់
            </button>
            <button
              type="submit"
              disabled={saving || accounts.length === 0}
              className="min-h-[44px] rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 dark:bg-amber-400 dark:text-slate-950 dark:hover:bg-amber-300 cursor-pointer"
            >
              {saving ? 'កំពុងរក្សាទុក...' : 'រក្សាទុកប្រតិបត្តិការ'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
