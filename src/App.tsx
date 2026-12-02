import React, { useEffect, useMemo, useRef, useState } from 'react';
import { User, onAuthStateChanged, sendPasswordResetEmail, signOut } from 'firebase/auth';
import { collection, doc, onSnapshot, query, where } from 'firebase/firestore';
import {
  ArrowLeftRight,
  BarChart3,
  Briefcase,
  Coins,
  Fuel,
  HandCoins,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PiggyBank,
  Plane,
  PlayCircle,
  Plus,
  Receipt,
  Settings,
  Sun,
  Target,
  Wallet,
  X,
} from 'lucide-react';
import { auth, db, handleFirestoreError } from './lib/firebase';
import {
  ensureMonthlySalaryRecord,
  ensureUserProfile,
  markBillPaid,
  recordDebtPayment,
  removeAccount,
  removeBill,
  removeDebt,
  removeMonthlyBudget,
  removeSavingsGoal,
  removeTransaction,
  removeTrip,
  saveAccount,
  saveBill,
  saveDebt,
  saveMonthlyBudget,
  saveSavingsGoal,
  saveTransaction,
  saveTrip,
  transferSavings,
  updateUserProfile,
} from './lib/ledgerService';
import {
  getPhnomPenhDayOfMonth,
  getPhnomPenhMonthISO,
  getPhnomPenhTodayISO,
} from './lib/money';
import { t } from './lib/i18n';
import {
  CurrencyCode,
  DebtRecord,
  FinancialAccount,
  LanguageCode,
  MonthlyBudget,
  OperationType,
  RecurringBill,
  SavingsGoal,
  ThemePreference,
  Transaction,
  TransactionModule,
  Trip,
  UserProfile,
} from './types/finance';
import { AuthScreen } from './components/AuthScreen';
import { DashboardView } from './components/DashboardView';
import { DailyExpensesView, FuelExpensesView } from './components/FuelDailyViews';
import {
  OtherIncomeView,
  SalaryView,
  TravelView,
} from './components/TravelIncomeSalaryViews';
import {
  BillsView,
  BudgetsView,
  DebtsView,
  SavingsView,
} from './components/BudgetsSavingsBillsDebtsViews';
import {
  ReportsView,
  SettingsView,
  TransactionsView,
} from './components/TransactionsReportsSettingsViews';
import { QuickAddModal } from './components/QuickAddModal';
import { AccountModal } from './components/AccountModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { TutorialVideoView } from './components/TutorialVideoView';

type ActiveSection =
  | 'dashboard'
  | 'transactions'
  | 'fuel'
  | 'daily'
  | 'travel'
  | 'income'
  | 'salary'
  | 'budgets'
  | 'savings'
  | 'bills'
  | 'debts'
  | 'reports'
  | 'guide'
  | 'settings';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [preAuthCurrency, setPreAuthCurrency] = useState<CurrencyCode>('USD');
  const [preAuthLang, setPreAuthLang] = useState<LanguageCode>('km');
  const [preAuthTheme, setPreAuthTheme] = useState<ThemePreference>('system');

  const [accounts, setAccounts] = useState<FinancialAccount[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budgets, setBudgets] = useState<MonthlyBudget[]>([]);
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [trips, setTrips] = useState<Trip[]>([]);
  const [bills, setBills] = useState<RecurringBill[]>([]);
  const [debts, setDebts] = useState<DebtRecord[]>([]);

  const [section, setSection] = useState<ActiveSection>('dashboard');
  const [selectedMonth, setSelectedMonth] = useState<string>(getPhnomPenhMonthISO());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickAddModule, setQuickAddModule] = useState<TransactionModule>('daily');
  const [quickAddTripId, setQuickAddTripId] = useState('');
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<FinancialAccount | null>(null);

  const salaryAttemptedMonth = useRef<string>('');

  useEffect(() => {
    const pref: ThemePreference = profile?.theme || preAuthTheme || 'system';
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const applyTheme = () => {
      const shouldDark = pref === 'dark' || (pref === 'system' && media.matches);
      document.documentElement.classList.toggle('dark', shouldDark);
    };
    applyTheme();
    if (pref === 'system') {
      media.addEventListener('change', applyTheme);
      return () => media.removeEventListener('change', applyTheme);
    }
    return undefined;
  }, [profile?.theme, preAuthTheme]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!user || !user.emailVerified) return;
    const params = new URLSearchParams(window.location.search);
    const shortcut = params.get('shortcut');
    if (!shortcut) return;
    if (shortcut === 'add') {
      setEditingTx(null);
      setQuickAddModule('daily');
      setQuickAddOpen(true);
    } else if (shortcut === 'fuel') {
      setSection('fuel');
    } else if (shortcut === 'reports') {
      setSection('reports');
    }
    params.delete('shortcut');
    const cleanQuery = params.toString();
    const cleanUrl = `${window.location.pathname}${cleanQuery ? `?${cleanQuery}` : ''}${window.location.hash}`;
    window.history.replaceState({}, '', cleanUrl);
  }, [user]);

  useEffect(() => {
    if (!user || !user.emailVerified) {
      setProfile(null);
      setAccounts([]);
      setTransactions([]);
      setBudgets([]);
      setGoals([]);
      setTrips([]);
      setBills([]);
      setDebts([]);
      return;
    }

    const uid = user.uid;
    void ensureUserProfile(
      uid,
      user.email || '',
      user.displayName || '',
      preAuthCurrency,
      preAuthLang
    );

    const unsubProfile = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          setProfile(snap.data() as UserProfile);
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}`)
    );

    const unsubAccounts = onSnapshot(
      query(collection(db, 'users', uid, 'accounts'), where('ownerId', '==', uid)),
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<FinancialAccount, 'id'>),
        }));
        list.sort((a, b) => a.name.localeCompare(b.name));
        setAccounts(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/accounts`)
    );

    const unsubTx = onSnapshot(
      query(collection(db, 'users', uid, 'transactions'), where('ownerId', '==', uid)),
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Transaction, 'id'>),
        }));
        list.sort((a, b) => b.date.localeCompare(a.date));
        setTransactions(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/transactions`)
    );

    const unsubBudgets = onSnapshot(
      query(collection(db, 'users', uid, 'monthly_budgets'), where('ownerId', '==', uid)),
      (snap) => {
        setBudgets(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MonthlyBudget, 'id'>) }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/monthly_budgets`)
    );

    const unsubGoals = onSnapshot(
      query(collection(db, 'users', uid, 'savings_goals'), where('ownerId', '==', uid)),
      (snap) => {
        setGoals(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SavingsGoal, 'id'>) })));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/savings_goals`)
    );

    const unsubTrips = onSnapshot(
      query(collection(db, 'users', uid, 'trips'), where('ownerId', '==', uid)),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Trip, 'id'>) }));
        list.sort((a, b) => b.startDate.localeCompare(a.startDate));
        setTrips(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/trips`)
    );

    const unsubBills = onSnapshot(
      query(collection(db, 'users', uid, 'bills'), where('ownerId', '==', uid)),
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<RecurringBill, 'id'>),
        }));
        list.sort((a, b) => a.dueDay - b.dueDay);
        setBills(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/bills`)
    );

    const unsubDebts = onSnapshot(
      query(collection(db, 'users', uid, 'debts'), where('ownerId', '==', uid)),
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<DebtRecord, 'id'>),
        }));
        list.sort((a, b) => a.dueDate.localeCompare(b.dueDate));
        setDebts(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/debts`)
    );

    return () => {
      unsubProfile();
      unsubAccounts();
      unsubTx();
      unsubBudgets();
      unsubGoals();
      unsubTrips();
      unsubBills();
      unsubDebts();
    };
  }, [user, preAuthCurrency, preAuthLang]);

  useEffect(() => {
    if (!user || !user.emailVerified || !profile) return;
    if (!profile.autoGenerateSalary || profile.salaryAmountMinor <= 0) return;
    if (accounts.length === 0) return;

    const currentMonth = getPhnomPenhMonthISO();
    const todayDay = getPhnomPenhDayOfMonth();
    if (todayDay < (profile.salaryDay || 1)) return;
    if (salaryAttemptedMonth.current === currentMonth) return;

    const alreadyInState = transactions.some((tx) => tx.id === `sal_${currentMonth}`);
    if (alreadyInState) {
      salaryAttemptedMonth.current = currentMonth;
      return;
    }

    salaryAttemptedMonth.current = currentMonth;
    void ensureMonthlySalaryRecord(user.uid, {
      month: currentMonth,
      day: profile.salaryDay || 1,
      amountMinor: profile.salaryAmountMinor,
      currency: profile.salaryCurrency || profile.currency,
      exchangeRate: profile.exchangeRate || 4050,
      account: accounts[0],
    });
  }, [user, profile, accounts, transactions]);

  const lang: LanguageCode = 'km';
  const displayCurrency = profile?.currency || 'USD';
  const exchangeRate = profile?.exchangeRate || 4050;

  const navItems: { id: ActiveSection; label: string; icon: React.ReactNode }[] = useMemo(
    () => [
      { id: 'dashboard', label: t(lang, 'navDashboard'), icon: <LayoutDashboard className="h-4 w-4" /> },
      { id: 'transactions', label: t(lang, 'navTransactions'), icon: <ArrowLeftRight className="h-4 w-4" /> },
      { id: 'fuel', label: t(lang, 'navFuel'), icon: <Fuel className="h-4 w-4" /> },
      { id: 'daily', label: t(lang, 'navDaily'), icon: <Wallet className="h-4 w-4" /> },
      { id: 'travel', label: t(lang, 'navTravel'), icon: <Plane className="h-4 w-4" /> },
      { id: 'income', label: t(lang, 'navIncome'), icon: <Coins className="h-4 w-4" /> },
      { id: 'salary', label: t(lang, 'navSalary'), icon: <Briefcase className="h-4 w-4" /> },
      { id: 'budgets', label: t(lang, 'navBudgets'), icon: <Target className="h-4 w-4" /> },
      { id: 'savings', label: t(lang, 'navSavings'), icon: <PiggyBank className="h-4 w-4" /> },
      { id: 'bills', label: t(lang, 'navBills'), icon: <Receipt className="h-4 w-4" /> },
      { id: 'debts', label: t(lang, 'navDebts'), icon: <HandCoins className="h-4 w-4" /> },
      { id: 'reports', label: t(lang, 'navReports'), icon: <BarChart3 className="h-4 w-4" /> },
      { id: 'guide', label: t(lang, 'navGuide'), icon: <PlayCircle className="h-4 w-4" /> },
      { id: 'settings', label: t(lang, 'navSettings'), icon: <Settings className="h-4 w-4" /> },
    ],
    [lang]
  );

  const openQuickAdd = (mod: TransactionModule = 'daily', tripId = '') => {
    setEditingTx(null);
    setQuickAddModule(mod);
    setQuickAddTripId(tripId);
    setQuickAddOpen(true);
  };

  const openEditTx = (tx: Transaction) => {
    setEditingTx(tx);
    setQuickAddModule(tx.module);
    setQuickAddTripId(tx.tripId || '');
    setQuickAddOpen(true);
  };

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-[#0B1220]">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-teal-700 border-t-transparent dark:border-amber-400" />
      </div>
    );
  }

  if (!user || !user.emailVerified) {
    return (
      <AuthScreen
        pendingVerificationUser={user && !user.emailVerified ? user : null}
        onVerificationRefreshed={async () => {
          if (auth.currentUser) {
            await auth.currentUser.reload();
            setUser(auth.currentUser ? { ...auth.currentUser } : null);
          }
        }}
        preferredCurrency={preAuthCurrency}
        onPreferredCurrencyChange={setPreAuthCurrency}
        lang={preAuthLang}
        onLangChange={setPreAuthLang}
        themePref={preAuthTheme}
        onThemePrefChange={setPreAuthTheme}
      />
    );
  }

  const uid = user.uid;
  const activeNav = navItems.find((item) => item.id === section);

  const toggleThemeQuick = async () => {
    const isCurrentlyDark = document.documentElement.classList.contains('dark');
    await updateUserProfile(uid, { theme: isCurrentlyDark ? 'light' : 'dark' });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#0B1220] dark:text-slate-100">
      {/* Desktop Left Sidebar */}
      <aside className="pt-safe fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200 bg-white lg:flex dark:border-slate-800 dark:bg-[#0F172A] print:hidden">
        <div className="flex items-center gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <img
            src="/pwa-192x192.png"
            alt="BORINA PERSONAL FINANCE PRO"
            className="h-9 w-9 shrink-0 rounded-xl shadow-xs"
          />
          <div className="min-w-0">
            <p className="truncate font-display text-xs font-extrabold tracking-wide text-slate-900 dark:text-white">
              BORINA FINANCE PRO
            </p>
            <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
              {profile?.displayName || user.email}
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold transition-colors cursor-pointer ${
                section === item.id
                  ? 'bg-teal-700 text-white dark:bg-amber-400 dark:text-slate-950'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/70'
              }`}
            >
              {item.icon}
              <span className="truncate">{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="border-t border-slate-200 p-4 space-y-2 dark:border-slate-800">
          <button
            type="button"
            onClick={() => {
              setEditingAccount(null);
              setAccountModalOpen(true);
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Wallet className="h-3.5 w-3.5" />
            <span>គ្រប់គ្រងកាបូបលុយ ({accounts.length})</span>
          </button>
          <button
            type="button"
            onClick={() => void signOut(auth)}
            className="flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>{t(lang, 'signOut')}</span>
          </button>
        </div>
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden print:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="pt-safe pb-safe relative z-10 flex w-72 max-w-[85vw] flex-col bg-white p-4 shadow-2xl dark:bg-[#0F172A]">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <img src="/pwa-192x192.png" alt="Borina" className="h-8 w-8 rounded-lg shadow-xs" />
                <span className="font-display text-xs font-extrabold text-slate-900 dark:text-white">
                  BORINA FINANCE PRO
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 cursor-pointer"
                aria-label="បិទម៉ឺនុយ"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="mt-3 flex-1 space-y-1 overflow-y-auto">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSection(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold cursor-pointer ${
                    section === item.id
                      ? 'bg-teal-700 text-white dark:bg-amber-400 dark:text-slate-950'
                      : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
            </nav>
            <div className="border-t border-slate-200 pt-3 space-y-2 dark:border-slate-800">
              <PWAInstallButton
                lang={lang}
                fullWidth
                label="ដាក់ Shortcut លើទូរសព្ទ"
              />
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setEditingAccount(null);
                  setAccountModalOpen(true);
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 py-2.5 text-xs font-semibold dark:border-slate-700 cursor-pointer"
              >
                <Wallet className="h-4 w-4" />
                <span>បន្ថែមកាបូប / គណនី</span>
              </button>
              <button
                type="button"
                onClick={() => void signOut(auth)}
                className="flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold text-rose-600 dark:text-rose-400 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span>{t(lang, 'signOut')}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="lg:pl-64">
        <OfflineIndicator />

        <header className="pt-safe-header sticky top-0 z-20 border-b border-slate-200 bg-white/90 px-3 pb-2.5 backdrop-blur-md sm:px-6 sm:pb-3 dark:border-slate-800 dark:bg-[#0B1220]/90 print:hidden">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 sm:gap-3">
            <div className="flex flex-1 items-center gap-2 sm:gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="inline-flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-700 lg:hidden dark:border-slate-700 dark:text-slate-200 cursor-pointer"
                aria-label="បើកម៉ឺនុយ"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate font-display text-sm font-bold text-slate-900 sm:text-lg dark:text-white">
                  {activeNav?.label || t(lang, 'appName')}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => e.target.value && setSelectedMonth(e.target.value)}
                aria-label="ជ្រើសរើសខែ"
                className="hidden sm:block min-h-[38px] rounded-xl border border-slate-200 bg-white px-2.5 font-mono text-xs text-slate-800 dark:border-slate-700 dark:bg-[#131C31] dark:text-white"
              />
              <button
                type="button"
                onClick={() => setSection('guide')}
                className={`hidden sm:inline-flex h-[38px] items-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                  section === 'guide'
                    ? 'border-teal-700 bg-teal-50 text-teal-800 dark:border-amber-400 dark:bg-amber-950/30 dark:text-amber-300'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200'
                }`}
                aria-label="មេរៀន និងវីដេអូ"
                title="មេរៀន និងវីដេអូណែនាំ"
              >
                <PlayCircle className="h-4 w-4 shrink-0" />
                <span className="hidden md:inline">វីដេអូបង្រៀន</span>
              </button>
              <button
                type="button"
                onClick={() => void toggleThemeQuick()}
                className="inline-flex h-[36px] w-[36px] sm:h-[38px] sm:w-[38px] items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 cursor-pointer"
                aria-label="ប្តូរពណ៌ផ្ទៃ"
              >
                <Sun className="hidden h-4 w-4 dark:block" />
                <Moon className="block h-4 w-4 dark:hidden" />
              </button>
              <PWAInstallButton lang={lang} compact />
              <button
                type="button"
                onClick={() => openQuickAdd('daily')}
                className="hidden sm:inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800 dark:bg-amber-400 dark:text-slate-950 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>{t(lang, 'addTransaction')}</span>
              </button>
            </div>
          </div>

          <div className="mx-auto mt-2 flex max-w-7xl items-center justify-between gap-2 sm:hidden">
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => e.target.value && setSelectedMonth(e.target.value)}
              aria-label="ជ្រើសរើសខែ"
              className="min-h-[34px] flex-1 rounded-lg border border-slate-200 bg-white px-2.5 font-mono text-xs text-slate-800 dark:border-slate-700 dark:bg-[#131C31] dark:text-white"
            />
            <button
              type="button"
              onClick={() => setSection('guide')}
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                section === 'guide'
                  ? 'border-teal-700 bg-teal-50 text-teal-800 dark:border-amber-400 dark:bg-amber-950/30 dark:text-amber-300'
                  : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200'
              }`}
            >
              <PlayCircle className="h-3.5 w-3.5 shrink-0" />
              <span>មេរៀន និងវីដេអូ</span>
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-3 py-4 pb-28 sm:px-6 sm:py-6 lg:pb-10">
          {section === 'dashboard' && (
            <DashboardView
              accounts={accounts}
              transactions={transactions}
              budgets={budgets}
              goals={goals}
              displayCurrency={displayCurrency}
              exchangeRate={exchangeRate}
              selectedMonth={selectedMonth}
              lang={lang}
              onOpenAddAccount={() => {
                setEditingAccount(null);
                setAccountModalOpen(true);
              }}
              onOpenTransactions={() => setSection('transactions')}
              onOpenBudgets={() => setSection('budgets')}
            />
          )}

          {section === 'transactions' && (
            <TransactionsView
              transactions={transactions}
              accounts={accounts}
              onEditTx={openEditTx}
              onDeleteTx={async (tx) => {
                const acc = accounts.find((a) => a.id === tx.accountId);
                await removeTransaction(uid, tx, acc);
              }}
            />
          )}

          {section === 'fuel' && (
            <FuelExpensesView
              transactions={transactions}
              budgets={budgets}
              accounts={accounts}
              selectedMonth={selectedMonth}
              displayCurrency={displayCurrency}
              onSaveFuelBudget={async (limitMinor, currency, isUnlimited) => {
                await saveMonthlyBudget(uid, {
                  month: selectedMonth,
                  scope: 'fuel',
                  category: 'Fuel',
                  limitMinor,
                  currency,
                  isUnlimited,
                });
              }}
              onAddFuelExpense={() => openQuickAdd('fuel')}
              onEditTx={openEditTx}
              onDeleteTx={async (tx) => {
                const acc = accounts.find((a) => a.id === tx.accountId);
                await removeTransaction(uid, tx, acc);
              }}
            />
          )}

          {section === 'daily' && (
            <DailyExpensesView
              transactions={transactions}
              budgets={budgets}
              selectedMonth={selectedMonth}
              displayCurrency={displayCurrency}
              onSaveDailyBudget={async (limitMinor, currency, isUnlimited) => {
                await saveMonthlyBudget(uid, {
                  month: selectedMonth,
                  scope: 'daily',
                  category: 'Daily Expenses',
                  limitMinor,
                  currency,
                  isUnlimited,
                });
              }}
              onAddDailyExpense={() => openQuickAdd('daily')}
              onAddShoppingExpense={() => openQuickAdd('shopping')}
              onEditTx={openEditTx}
              onDeleteTx={async (tx) => {
                const acc = accounts.find((a) => a.id === tx.accountId);
                await removeTransaction(uid, tx, acc);
              }}
            />
          )}

          {section === 'travel' && (
            <TravelView
              trips={trips}
              transactions={transactions}
              displayCurrency={displayCurrency}
              onSaveTrip={async (payload) => {
                await saveTrip(uid, payload);
              }}
              onDeleteTrip={async (tripId) => {
                await removeTrip(uid, tripId);
              }}
              onAddTripExpense={(tripId) => openQuickAdd('travel', tripId)}
              onEditTx={openEditTx}
              onDeleteTx={async (tx) => {
                const acc = accounts.find((a) => a.id === tx.accountId);
                await removeTransaction(uid, tx, acc);
              }}
            />
          )}

          {section === 'income' && (
            <OtherIncomeView
              transactions={transactions}
              selectedMonth={selectedMonth}
              displayCurrency={displayCurrency}
              onAddIncome={() => openQuickAdd('other_income')}
              onEditTx={openEditTx}
              onDeleteTx={async (tx) => {
                const acc = accounts.find((a) => a.id === tx.accountId);
                await removeTransaction(uid, tx, acc);
              }}
            />
          )}

          {section === 'salary' && profile && (
            <SalaryView
              profile={profile}
              accounts={accounts}
              transactions={transactions}
              selectedMonth={selectedMonth}
              onUpdateSalarySettings={async (updates) => {
                await updateUserProfile(uid, updates);
              }}
              onGenerateSalaryNow={async (account) => {
                return ensureMonthlySalaryRecord(uid, {
                  month: selectedMonth,
                  day: profile.salaryDay || 1,
                  amountMinor: profile.salaryAmountMinor,
                  currency: profile.salaryCurrency || profile.currency,
                  exchangeRate: profile.exchangeRate || 4050,
                  account,
                });
              }}
              onEditTx={openEditTx}
              onDeleteTx={async (tx) => {
                const acc = accounts.find((a) => a.id === tx.accountId);
                await removeTransaction(uid, tx, acc);
              }}
            />
          )}

          {section === 'budgets' && (
            <BudgetsView
              budgets={budgets}
              transactions={transactions}
              selectedMonth={selectedMonth}
              displayCurrency={displayCurrency}
              onSaveBudget={async (payload) => {
                await saveMonthlyBudget(uid, payload);
              }}
              onDeleteBudget={async (budgetId) => {
                await removeMonthlyBudget(uid, budgetId);
              }}
            />
          )}

          {section === 'savings' && (
            <SavingsView
              goals={goals}
              accounts={accounts}
              transactions={transactions}
              displayCurrency={displayCurrency}
              exchangeRate={exchangeRate}
              onSaveGoal={async (payload) => {
                await saveSavingsGoal(uid, payload);
              }}
              onDeleteGoal={async (goalId) => {
                await removeSavingsGoal(uid, goalId);
              }}
              onTransferSavings={async (payload) => {
                await transferSavings(uid, {
                  ...payload,
                  exchangeRate,
                });
              }}
            />
          )}

          {section === 'bills' && (
            <BillsView
              bills={bills}
              accounts={accounts}
              transactions={transactions}
              selectedMonth={selectedMonth}
              displayCurrency={displayCurrency}
              onSaveBill={async (payload) => {
                await saveBill(uid, payload);
              }}
              onMarkPaid={async (bill, acc) => {
                await markBillPaid(
                  uid,
                  bill,
                  acc,
                  selectedMonth,
                  getPhnomPenhTodayISO(),
                  exchangeRate
                );
              }}
              onDeleteBill={async (billId) => {
                await removeBill(uid, billId);
              }}
            />
          )}

          {section === 'debts' && (
            <DebtsView
              uid={uid}
              debts={debts}
              displayCurrency={displayCurrency}
              exchangeRate={exchangeRate}
              onSaveDebt={async (payload) => {
                await saveDebt(uid, payload);
              }}
              onRecordPayment={async (debt, amountMinor, date, note) => {
                await recordDebtPayment(uid, debt, amountMinor, date, note);
              }}
              onDeleteDebt={async (debtId) => {
                await removeDebt(uid, debtId);
              }}
            />
          )}

          {section === 'reports' && (
            <ReportsView
              transactions={transactions}
              budgets={budgets}
              goals={goals}
              displayCurrency={displayCurrency}
              exchangeRate={exchangeRate}
              selectedMonth={selectedMonth}
            />
          )}

          {section === 'guide' && (
            <TutorialVideoView onNavigateSection={(target) => setSection(target)} />
          )}

          {section === 'settings' && profile && (
            <SettingsView
              profile={profile}
              transactions={transactions}
              accounts={accounts}
              budgets={budgets}
              goals={goals}
              onUpdateProfile={async (updates) => {
                await updateUserProfile(uid, updates);
              }}
              onResetPasswordEmail={async () => {
                if (user.email) {
                  await sendPasswordResetEmail(auth, user.email);
                }
              }}
            />
          )}
        </main>
      </div>

      {/* Mobile Floating Quick Add + Bottom Navigation */}
      <button
        type="button"
        onClick={() => openQuickAdd('daily')}
        aria-label="កត់ត្រាប្រតិបត្តិការរហ័ស"
        className="fixed bottom-20 right-4 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-teal-700 text-white shadow-xl hover:bg-teal-800 sm:hidden dark:bg-amber-400 dark:text-slate-950 cursor-pointer print:hidden"
      >
        <Plus className="h-6 w-6" />
      </button>

      <nav className="pb-safe fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-slate-200 bg-white/95 px-1 pt-1.5 backdrop-blur-md lg:hidden dark:border-slate-800 dark:bg-[#0F172A]/95 print:hidden">
        {(
          [
            { id: 'dashboard', label: 'ទំព័រដើម', icon: <LayoutDashboard className="h-4 w-4" /> },
            { id: 'transactions', label: 'ប្រតិបត្តិការ', icon: <ArrowLeftRight className="h-4 w-4" /> },
            { id: 'fuel', label: 'ថ្លៃសាំង', icon: <Fuel className="h-4 w-4" /> },
            { id: 'budgets', label: 'ថវិកា', icon: <Target className="h-4 w-4" /> },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setSection(item.id)}
            className={`flex min-w-0 flex-col items-center justify-center gap-0.5 px-0.5 py-1 text-[10px] sm:text-[11px] font-medium cursor-pointer ${
              section === item.id
                ? 'text-teal-700 dark:text-amber-300'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {item.icon}
            <span className="max-w-full truncate">{item.label}</span>
          </button>
        ))}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="flex min-w-0 flex-col items-center justify-center gap-0.5 px-0.5 py-1 text-[10px] sm:text-[11px] font-medium text-slate-500 dark:text-slate-400 cursor-pointer"
        >
          <Menu className="h-4 w-4" />
          <span className="max-w-full truncate">បន្ថែម</span>
        </button>
      </nav>

      {/* Modals */}
      <QuickAddModal
        open={quickAddOpen}
        accounts={accounts}
        trips={trips}
        defaultModule={quickAddModule}
        defaultTripId={quickAddTripId}
        editingTx={editingTx}
        defaultCurrency={displayCurrency}
        exchangeRate={exchangeRate}
        onClose={() => {
          setQuickAddOpen(false);
          setEditingTx(null);
        }}
        onCreateQuickWallet={async () => {
          await saveAccount(uid, {
            name: 'កាបូបលុយសុទ្ធ',
            type: 'cash',
            balanceMinor: 0,
            khrBalanceMinor: 0,
            institution: 'សាច់ប្រាក់ផ្ទាល់',
          });
        }}
        onSave={async (payload) => {
          const acc = accounts.find((a) => a.id === payload.accountId);
          if (!acc) throw new Error('សូមជ្រើសរើសគណនីត្រឹមត្រូវ។');
          const prevAcc = editingTx
            ? accounts.find((a) => a.id === editingTx.accountId) || null
            : null;
          const toAcc = payload.toAccountId
            ? accounts.find((a) => a.id === payload.toAccountId) || null
            : null;
          await saveTransaction(uid, {
            id: editingTx?.id,
            existingTx: editingTx,
            account: acc,
            previousAccount: prevAcc,
            toAccount: toAcc,
            type: payload.type,
            module: payload.module,
            category: payload.category,
            subCategory: payload.subCategory,
            amountMinor: payload.amountMinor,
            currency: payload.currency,
            exchangeRateUsed: payload.exchangeRateUsed,
            date: payload.date,
            merchant: payload.merchant,
            note: payload.note,
            paymentMethod: payload.paymentMethod,
            quantity: payload.quantity,
            receiptDataUrl: payload.receiptDataUrl,
            tripId: payload.tripId,
          });
        }}
      />

      <AccountModal
        open={accountModalOpen}
        editingAccount={editingAccount}
        onClose={() => {
          setAccountModalOpen(false);
          setEditingAccount(null);
        }}
        onSave={async (payload) => {
          await saveAccount(uid, payload);
        }}
      />

      {accountModalOpen && accounts.length > 0 && !editingAccount && (
        <div className="fixed bottom-4 left-4 z-50 hidden max-w-xs rounded-2xl border border-slate-200 bg-white p-4 shadow-xl lg:block dark:border-slate-800 dark:bg-[#131C31]">
          <p className="text-xs font-bold text-slate-900 dark:text-white">គណនីដែលមានស្រាប់</p>
          <div className="mt-2 space-y-1.5">
            {accounts.map((a) => (
              <div key={a.id} className="flex items-center justify-between gap-2 text-xs">
                <span className="truncate text-slate-700 dark:text-slate-300">{a.name}</span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => setEditingAccount(a)}
                    className="text-teal-700 hover:underline dark:text-amber-300 cursor-pointer"
                  >
                    កែប្រែ
                  </button>
                  <button
                    type="button"
                    onClick={() => void removeAccount(uid, a.id)}
                    className="text-rose-600 hover:underline cursor-pointer"
                  >
                    លុប
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
