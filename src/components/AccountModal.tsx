import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { AccountType, FinancialAccount } from '../types/finance';
import { fromMinorUnits, toMinorUnits } from '../lib/money';

interface AccountModalProps {
  open: boolean;
  editingAccount: FinancialAccount | null;
  onClose: () => void;
  onSave: (payload: {
    id?: string;
    name: string;
    type: AccountType;
    balanceMinor: number;
    khrBalanceMinor: number;
    institution: string;
  }) => Promise<void>;
}

const ACCOUNT_TYPES: { value: AccountType; label: string }[] = [
  { value: 'cash', label: 'កាបូបលុយសុទ្ធ' },
  { value: 'checking', label: 'គណនីធនាគារ / ចរន្ត' },
  { value: 'savings', label: 'គណនីសន្សំ' },
  { value: 'credit', label: 'កាតឥណទាន' },
  { value: 'investment', label: 'គណនីវិនិយោគ' },
];

export const AccountModal: React.FC<AccountModalProps> = ({
  open,
  editingAccount,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [type, setType] = useState<AccountType>('checking');
  const [usdBalanceStr, setUsdBalanceStr] = useState('0');
  const [khrBalanceStr, setKhrBalanceStr] = useState('0');
  const [institution, setInstitution] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingAccount) {
      setName(editingAccount.name);
      setType(editingAccount.type);
      setUsdBalanceStr(String(fromMinorUnits(editingAccount.balanceMinor, 'USD')));
      setKhrBalanceStr(String(fromMinorUnits(editingAccount.khrBalanceMinor, 'KHR')));
      setInstitution(editingAccount.institution);
    } else {
      setName('');
      setType('checking');
      setUsdBalanceStr('0');
      setKhrBalanceStr('0');
      setInstitution('');
    }
  }, [open, editingAccount]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const usdNum = Number(usdBalanceStr || '0');
    const khrNum = Number(khrBalanceStr || '0');
    if (!Number.isFinite(usdNum) || !Number.isFinite(khrNum)) {
      setError('សូមបញ្ចូលសមតុល្យចាប់ផ្តើមជាលេខត្រឹមត្រូវសម្រាប់ USD និង KHR។');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSave({
        id: editingAccount?.id,
        name: name.trim(),
        type,
        balanceMinor: toMinorUnits(usdNum, 'USD'),
        khrBalanceMinor: toMinorUnits(khrNum, 'KHR'),
        institution: institution.trim(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'មិនអាចរក្សាទុកគណនីបានទេ។');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/70 p-0 sm:p-4 backdrop-blur-xs">
      <div className="pb-safe modal-sheet-scroll w-full max-w-md overflow-y-auto rounded-t-3xl sm:rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-2xl dark:border-slate-800 dark:bg-[#131C31]">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-300 dark:bg-slate-700 sm:hidden" />
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            {editingAccount ? 'កែប្រែកាបូប / គណនី' : 'បន្ថែមកាបូប / គណនីធនាគារ'}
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

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              ឈ្មោះគណនី / កាបូបលុយ
            </label>
            <input
              type="text"
              required
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="ធនាគារ ABA / កាបូបលុយសុទ្ធ"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-teal-700 dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              ប្រភេទគណនី
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as AccountType)}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-teal-700 dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
            >
              {ACCOUNT_TYPES.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                សមតុល្យដុល្លារ ($)
              </label>
              <input
                type="number"
                step="0.01"
                required
                value={usdBalanceStr}
                onChange={(e) => setUsdBalanceStr(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 font-mono text-sm text-slate-900 outline-none focus:border-teal-700 dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                សមតុល្យរៀល (៛)
              </label>
              <input
                type="number"
                step="1"
                required
                value={khrBalanceStr}
                onChange={(e) => setKhrBalanceStr(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 font-mono text-sm text-slate-900 outline-none focus:border-teal-700 dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              ធនាគារ ឬស្ថាប័ន (ស្រេចចិត្ត)
            </label>
            <input
              type="text"
              maxLength={80}
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
              placeholder="ABA, អេស៊ីលីដា, វីង, លុយសុទ្ធ..."
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-teal-700 dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
            />
          </div>

          {error && (
            <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
            >
              បោះបង់
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 dark:bg-amber-400 dark:text-slate-950 dark:hover:bg-amber-300 cursor-pointer"
            >
              {saving ? 'កំពុងរក្សាទុក...' : 'រក្សាទុកគណនី'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
