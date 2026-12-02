import assert from 'node:assert/strict';
import {
  computeFinancialSummary,
  convertMinor,
  formatMinorMoney,
  toMinorUnits,
} from '../src/lib/money';
import type { Transaction } from '../src/types/finance';

// 1. Fuel $30 budget - $2 fill = $28 remaining (integer cents)
const fuelBudgetMinor = toMinorUnits('30.00', 'USD');
const fuelFillMinor = toMinorUnits('2.00', 'USD');
assert.equal(fuelBudgetMinor, 3000);
assert.equal(fuelFillMinor, 200);
assert.equal(fuelBudgetMinor - fuelFillMinor, 2800);
assert.equal(formatMinorMoney(fuelBudgetMinor - fuelFillMinor, 'USD'), '$28.00');

// 2. Preserved historical exchange rate & USD <-> KHR minor-unit conversion
assert.equal(convertMinor(100, 'USD', 'KHR', 4050), 4050);
assert.equal(convertMinor(8100, 'KHR', 'USD', 4050), 200);

// 3. Consolidated summary: Income - Expenses - Net Savings Transfers (no double counting)
const sampleTxs: Transaction[] = [
  {
    id: 'sal_2026-12',
    ownerId: 'u1',
    accountId: 'acc1',
    toAccountId: '',
    type: 'income',
    module: 'salary',
    category: 'Monthly Salary',
    subCategory: 'Auto Salary',
    amountMinor: 100000, // $1,000.00
    currency: 'USD',
    exchangeRateUsed: 4050,
    date: '2026-12-01',
    merchant: 'Monthly Salary',
    note: '',
    paymentMethod: 'ABA Bank',
    quantity: 1,
    receiptDataUrl: '',
    tripId: '',
  },
  {
    id: 'tx_fuel_1',
    ownerId: 'u1',
    accountId: 'acc1',
    toAccountId: '',
    type: 'expense',
    module: 'fuel',
    category: 'Fuel',
    subCategory: 'Motorcycle Fuel',
    amountMinor: 8100, // 8100 KHR @ 4050 = $2.00
    currency: 'KHR',
    exchangeRateUsed: 4050,
    date: '2026-12-02',
    merchant: 'Tela',
    note: '',
    paymentMethod: 'Cash',
    quantity: 1,
    receiptDataUrl: '',
    tripId: '',
  },
  {
    id: 'sav_1',
    ownerId: 'u1',
    accountId: 'acc1',
    toAccountId: 'gol1',
    type: 'transfer',
    module: 'savings',
    category: 'Emergency Fund',
    subCategory: 'deposit',
    amountMinor: 20000, // $200.00 transfer to savings
    currency: 'USD',
    exchangeRateUsed: 4050,
    date: '2026-12-03',
    merchant: 'Emergency Fund',
    note: '',
    paymentMethod: 'ABA Bank',
    quantity: 1,
    receiptDataUrl: '',
    tripId: '',
  },
];

const summary = computeFinancialSummary(sampleTxs, 'USD', '2026-12');
assert.equal(summary.totalIncomeMinor, 100000);
assert.equal(summary.totalExpensesMinor, 200);
assert.equal(summary.netSavingsTransfersMinor, 20000);
assert.equal(summary.availableBalanceMinor, 79800); // $1000 - $2 - $200 = $798.00

console.log('All financial arithmetic assertions passed:', {
  fuelRemaining: formatMinorMoney(fuelBudgetMinor - fuelFillMinor, 'USD'),
  availableBalance: formatMinorMoney(summary.availableBalanceMinor, 'USD'),
});
