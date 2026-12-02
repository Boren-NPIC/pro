import { CurrencyCode, Transaction } from '../types/finance';

export const FUEL_VEHICLES = ['Car Fuel', 'Motorcycle Fuel', 'Other Vehicle Fuel'] as const;

export const DAILY_CATEGORIES = [
  'Food',
  'Drinks',
  'Coffee',
  'Shopping',
  'Transportation',
  'Personal Care',
  'Household',
  'Entertainment',
  'Other Expenses',
] as const;

export const TRAVEL_CATEGORIES = [
  'Transportation',
  'Hotel',
  'Food',
  'Entertainment',
  'Other',
] as const;

export const BILL_CATEGORIES = [
  'Electricity',
  'Water',
  'Internet',
  'Phone',
  'Rent',
  'Subscriptions',
  'Other',
] as const;

export const OTHER_INCOME_CATEGORIES = [
  'Business Income',
  'Commission',
  'Freelance',
  'Online Income',
  'Investment Income',
  'Gifts',
  'Other Income',
] as const;

export const PAYMENT_METHODS = ['Cash', 'ABA Bank', 'ACLEDA', 'Wing', 'Card', 'Other'] as const;

export const PHNOM_PENH_TZ = 'Asia/Phnom_Penh';

/**
 * Convert human-readable amount string/number into integer minor units.
 * USD -> integer cents (x 100); KHR -> integer Riel (x 1).
 */
export function toMinorUnits(amount: number | string, currency: CurrencyCode): number {
  const str = String(amount).trim().replace(/,/g, '');
  if (!str || Number.isNaN(Number(str))) return 0;
  if (currency === 'KHR') {
    return Math.round(Number(str));
  }
  const neg = str.startsWith('-');
  const clean = neg ? str.slice(1) : str;
  const [wholePart = '0', fracPart = ''] = clean.split('.');
  const whole = parseInt(wholePart || '0', 10) || 0;
  const paddedFrac = (fracPart + '00').slice(0, 2);
  const cents = parseInt(paddedFrac, 10) || 0;
  const total = whole * 100 + cents;
  return neg ? -total : total;
}

export function fromMinorUnits(minor: number, currency: CurrencyCode): number {
  if (currency === 'KHR') return Math.round(minor);
  return minor / 100;
}

/**
 * Convert any transaction's integer minor amount into target display currency minor units
 * using the preserved historical exchangeRateUsed (never mutating past records).
 */
export function convertMinor(
  minor: number,
  fromCurrency: CurrencyCode,
  toCurrency: CurrencyCode,
  exchangeRateUsed: number
): number {
  if (fromCurrency === toCurrency) return minor;
  const safeRate = exchangeRateUsed > 0 ? exchangeRateUsed : 4050;
  if (fromCurrency === 'USD' && toCurrency === 'KHR') {
    // minor is cents: (cents / 100) * rate
    return Math.round((minor * safeRate) / 100);
  }
  if (fromCurrency === 'KHR' && toCurrency === 'USD') {
    // minor is Riel: (riel / rate) * 100 cents
    return Math.round((minor * 100) / safeRate);
  }
  return minor;
}

export function formatMinorMoney(minor: number, currency: CurrencyCode = 'USD'): string {
  if (currency === 'KHR') {
    const formatted = new Intl.NumberFormat('en-US', {
      maximumFractionDigits: 0,
    }).format(Math.round(minor));
    return `៛${formatted}`;
  }
  const neg = minor < 0;
  const abs = Math.abs(Math.round(minor));
  const dollars = Math.floor(abs / 100);
  const cents = abs % 100;
  const formattedDollars = new Intl.NumberFormat('en-US').format(dollars);
  return `${neg ? '-' : ''}$${formattedDollars}.${String(cents).padStart(2, '0')}`;
}

export function getPhnomPenhTodayISO(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: PHNOM_PENH_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function getPhnomPenhDayOfMonth(): number {
  const today = getPhnomPenhTodayISO();
  return parseInt(today.slice(8, 10), 10) || 1;
}

export function getPhnomPenhMonthISO(): string {
  return getPhnomPenhTodayISO().slice(0, 7);
}

export function formatMonthLabel(ym: string): string {
  const [y, m] = ym.split('-').map(Number);
  if (!y || !m) return ym;
  return `ខែ ${String(m).padStart(2, '0')} ឆ្នាំ ${y}`;
}

export function createDocId(prefix: string): string {
  const raw =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : Math.random().toString(36).slice(2, 14) + Date.now().toString(36);
  return `${prefix}_${raw}`;
}

/**
 * Consolidated integer minor-unit financial summary in displayCurrency.
 * Uses each transaction's preserved exchangeRateUsed.
 * Formula: Available Balance = Total Income - Total Expenses - Net Savings Transfers.
 */
export function computeFinancialSummary(
  transactions: Transaction[],
  displayCurrency: CurrencyCode,
  monthFilter?: string
) {
  let totalIncomeMinor = 0;
  let totalExpensesMinor = 0;
  let netSavingsTransfersMinor = 0;

  for (const tx of transactions) {
    if (monthFilter && !tx.date.startsWith(monthFilter)) continue;
    const val = convertMinor(tx.amountMinor, tx.currency, displayCurrency, tx.exchangeRateUsed);
    if (tx.type === 'income') {
      totalIncomeMinor += val;
    } else if (tx.type === 'expense') {
      totalExpensesMinor += val;
    } else if (tx.type === 'transfer' && tx.module === 'savings') {
      if (tx.subCategory === 'withdraw') {
        netSavingsTransfersMinor -= val;
      } else {
        netSavingsTransfersMinor += val;
      }
    }
  }

  const availableBalanceMinor = totalIncomeMinor - totalExpensesMinor - netSavingsTransfersMinor;
  return {
    totalIncomeMinor,
    totalExpensesMinor,
    netSavingsTransfersMinor,
    availableBalanceMinor,
  };
}

/**
 * Compress receipt image client-side to <= ~80KB JPEG Data URL for safe Firestore storage.
 */
export async function compressReceiptImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const maxDim = 720;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.68);
        if (dataUrl.length > 240000) {
          resolve(canvas.toDataURL('image/jpeg', 0.45));
        } else {
          resolve(dataUrl);
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
