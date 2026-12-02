# BORINA PERSONAL FINANCE PRO — Installation & Deployment Guide

## 1. Live Cloud Database & Privacy Architecture
- **Active Cloud Backend**: Connected to **Firebase Authentication & Cloud Firestore** (`firebase-applet-config.json`), enforcing strict verified-owner document isolation (`/users/{uid}/...`) with `request.auth.token.email_verified == true`.
- **Zero Admin Backdoor**: Firestore security rules (`firestore.rules`) grant no administrator read/list access to private balances, accounts, budgets, debts, receipts, or transactions.
- **Supabase PostgreSQL Migration Included**: For Supabase deployments, execute `supabase/migrations/001_initial_schema.sql` inside your Supabase SQL Editor. All 13 tables (`profiles`, `user_settings`, `accounts`, `categories`, `trips`, `transactions`, `trip_expenses`, `monthly_budgets`, `savings_goals`, `savings_transactions`, `recurring_bills`, `debts`, `notifications`) use integer minor-unit `BIGINT` storage and enforce `ENABLE ROW LEVEL SECURITY` + `FORCE ROW LEVEL SECURITY` scoped to `auth.uid()`. Never expose `SUPABASE_SERVICE_ROLE_KEY` in client code.

---

## 2. Mobile App Installation (PWA)
**BORINA PERSONAL FINANCE PRO** ships as an installable Progressive Web App (`manifest.webmanifest` + Workbox Service Worker):

### Android (Chrome / Edge / Samsung Internet)
1. Open the public HTTPS URL in Chrome.
2. Tap **Install App** in the header or inside **Settings → Install & Distribution**, or select **Add to Home screen / Install app** from the browser menu.
3. Launch **BorinaPro** from the home screen icon in standalone mode (without browser navigation bars).

### iPhone & iPad (Safari)
1. Open the public HTTPS URL in **Safari**.
2. Tap the **Share** icon in the Safari toolbar.
3. Scroll down and select **Add to Home Screen**, then tap **Add**.
4. Uses `apple-touch-icon.png` (180×180) and `apple-mobile-web-app-capable="yes"` for full-screen launch.

---

## 3. Deploying to Vercel
1. Connect this repository to [Vercel](https://vercel.com/).
2. Set Framework Preset to **Vite**, Build Command to `npm run build`, and Output Directory to `dist`.
3. Add environment variables from `.env.example` (never add `SUPABASE_SERVICE_ROLE_KEY` to client-side variables).

---

## 4. Building the Windows Desktop Installer (`.exe`)
The `desktop/` folder contains the complete Electron + NSIS configuration (`desktop/main.cjs`, `desktop/electron-builder.yml`, `desktop/build/icon.ico`, `desktop/build-windows.bat`).
> **Note**: Because the cloud Linux preview environment lacks Windows NSIS/Wine binaries, compile the `.exe` on a Windows machine or trigger the included `.github/workflows/build-windows-exe.yml` workflow.

Run on Windows (`desktop\build-windows.bat` or manually):
```bash
npm install
npm run build
cd desktop
npm install
npm run build:win
```
Output installer: `desktop/release/BORINA PERSONAL FINANCE PRO Setup 1.0.0.exe` (Desktop shortcut, Start Menu shortcut, application icon, and standard Windows uninstaller).

---

## 5. Source Code ZIP Distribution
The complete source archive (React PWA, Electron desktop project, 13-table Supabase SQL migration, Firestore security rules, and icons) is served directly from `/downloads/clearledger-distribution.zip` inside **Settings**.
