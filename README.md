# BORINA PERSONAL FINANCE PRO

Private, bilingual (**Khmer + English**), multi-currency (**USD `$` + Cambodian Riel `៛`**) personal finance application built for Web, Mobile PWA (iOS & Android), and Windows Desktop (Electron + NSIS).

## Core Modules
- **Dashboard**: Real-time Available Balance, Monthly & All-Time Income/Expenses, Savings Reserves, Budget Alerts (80% / 90% / 100%), Recharts Income vs Expenses & Category Breakdown.
- **Transactions**: Search, filter by type/module/date range, sort, receipt photo preview, and confirmation delete.
- **Fuel Expenses**: Separate Car / Motorcycle / Other Vehicle fuel tracking, automatic remaining budget deduction, Unlimited mode, receipt upload.
- **Daily Expenses & Shopping**: Food, Drinks, Coffee, Shopping (product + quantity), Transport, Household, Personal Care, Entertainment, with budget limits.
- **Travel & Entertainment**: Trip creation with planned trip budgets and category breakdown (Transportation, Hotel, Food, Entertainment).
- **Other Income & Monthly Salary**: Business/Commission/Freelance/Online income + recurring Monthly Salary configuration with duplicate-safe monthly generation (`sal_YYYY-MM`).
- **Budgets, Savings & Emergency Fund, Bills & Utilities, Debts, Reports & Settings**: Complete financial suite with CSV, Excel (`.xls`), Print-to-PDF, and JSON Backup exports.

## Integer Minor-Unit Accuracy
All financial math uses integer minor units (USD cents and integer KHR Riel) and preserves each transaction's `exchangeRateUsed` so historical records never shift if the exchange rate is updated later.

See `INSTALLATION_AND_DEPLOYMENT.md` for PWA, Vercel, Supabase SQL (`supabase/migrations/001_initial_schema.sql`), and Windows `.exe` (`desktop/`) build instructions.
