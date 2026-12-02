import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  ArrowRight,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  MailCheck,
  Monitor,
  Moon,
  PlayCircle,
  RefreshCw,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';
import { t } from '../lib/i18n';
import { CurrencyCode, LanguageCode, ThemePreference } from '../types/finance';
import { PWAInstallButton } from './PWAInstallButton';

interface AuthScreenProps {
  pendingVerificationUser: User | null;
  onVerificationRefreshed: () => Promise<void>;
  preferredCurrency: CurrencyCode;
  onPreferredCurrencyChange: (currency: CurrencyCode) => void;
  lang: LanguageCode;
  onLangChange: (lang: LanguageCode) => void;
  themePref: ThemePreference;
  onThemePrefChange: (pref: ThemePreference) => void;
}

type AuthMode = 'signin' | 'signup' | 'reset';

export const AuthScreen: React.FC<AuthScreenProps> = ({
  pendingVerificationUser,
  onVerificationRefreshed,
  preferredCurrency,
  onPreferredCurrencyChange,
  lang,
  themePref,
  onThemePrefChange,
}) => {
  const [mode, setMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [emailProviderDisabledHint, setEmailProviderDisabledHint] = useState(false);
  const [unauthorizedDomainHint, setUnauthorizedDomainHint] = useState(false);
  const [copiedDomain, setCopiedDomain] = useState(false);
  const [showVideoModal, setShowVideoModal] = useState(false);

  const currentHost = typeof window !== 'undefined' ? window.location.hostname : '';

  const cycleTheme = () => {
    const next: ThemePreference =
      themePref === 'system' ? 'dark' : themePref === 'dark' ? 'light' : 'system';
    onThemePrefChange(next);
  };

  const mapAuthError = (err: unknown): string => {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/unauthorized-domain') {
      setUnauthorizedDomainHint(true);
      return 'ឈ្មោះដែន (Domain) បច្ចុប្បន្នមិនទាន់ត្រូវបានអនុញ្ញាតសម្រាប់ការចូលដោយ Google នៅក្នុង Firebase នៅឡើយទេ។ សូមបន្ថែមឈ្មោះដែនខាងក្រោមទៅក្នុង Firebase Console ឬចូលដោយអ៊ីមែល និងពាក្យសម្ងាត់។';
    }
    if (code === 'auth/operation-not-allowed') {
      setEmailProviderDisabledHint(true);
      return 'ការចូលដោយអ៊ីមែល និងពាក្យសម្ងាត់មិនទាន់បើកនៅក្នុង Firebase Console នៅឡើយទេ។ សូមបន្តជាមួយ Google ខាងក្រោម ឬបើក Email/Password នៅក្នុង Firebase Console។';
    }
    if (code === 'auth/email-already-in-use') {
      return 'អ៊ីមែលនេះមានគណនីរួចហើយ។ សូមចូលគណនី ឬកំណត់ពាក្យសម្ងាត់ឡើងវិញ។';
    }
    if (code === 'auth/invalid-email') {
      return 'ទម្រង់អ៊ីមែលមិនត្រឹមត្រូវទេ។';
    }
    if (
      code === 'auth/invalid-credential' ||
      code === 'auth/wrong-password' ||
      code === 'auth/user-not-found'
    ) {
      return 'អ៊ីមែល ឬពាក្យសម្ងាត់មិនត្រឹមត្រូវទេ។';
    }
    if (code === 'auth/weak-password') {
      return 'ពាក្យសម្ងាត់ត្រូវមានយ៉ាងតិច ៦ តួអក្សរ។';
    }
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      return 'ផ្ទាំងចូលគណនីត្រូវបានបិទមុនពេលបញ្ចប់។';
    }
    if (code === 'auth/popup-blocked') {
      return 'កម្មវិធីរុករកបានទប់ស្កាត់ផ្ទាំង Popup។ សូមអនុញ្ញាត Popups រួចសាកល្បងម្តងទៀត។';
    }
    if (code === 'auth/network-request-failed') {
      return 'បញ្ហាការតភ្ជាប់អ៊ីនធឺណិត។ សូមពិនិត្យការតភ្ជាប់របស់អ្នក។';
    }
    if (code === 'auth/too-many-requests') {
      return 'ព្យាយាមច្រើនដងពេក។ សូមរង់ចាំបន្តិចរួចសាកល្បងម្តងទៀត។';
    }
    return err instanceof Error ? err.message : 'ការផ្ទៀងផ្ទាត់គណនីមានបញ្ហា។';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);
    setEmailProviderDisabledHint(false);
    setUnauthorizedDomainHint(false);
    setLoading(true);
    try {
      if (mode === 'signin') {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      } else if (mode === 'signup') {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        if (displayName.trim()) {
          await updateProfile(cred.user, { displayName: displayName.trim().slice(0, 80) });
        }
        await sendEmailVerification(cred.user);
        setInfoMessage('បានបង្កើតគណនីជោគជ័យ។ តំណភ្ជាប់ផ្ទៀងផ្ទាត់ត្រូវបានផ្ញើទៅអ៊ីមែលរបស់អ្នកហើយ។');
      } else {
        await sendPasswordResetEmail(auth, email.trim());
        setInfoMessage('តំណភ្ជាប់កំណត់ពាក្យសម្ងាត់ឡើងវិញត្រូវបានផ្ញើទៅអ៊ីមែលរបស់អ្នកហើយ។');
      }
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setInfoMessage(null);
    setEmailProviderDisabledHint(false);
    setUnauthorizedDomainHint(false);
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!pendingVerificationUser) return;
    setLoading(true);
    setError(null);
    setInfoMessage(null);
    try {
      await sendEmailVerification(pendingVerificationUser);
      setInfoMessage('បានផ្ញើតំណភ្ជាប់ផ្ទៀងផ្ទាត់ម្តងទៀតទៅអ៊ីមែលរបស់អ្នកហើយ។');
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#0B1220] dark:text-slate-100">
      <header className="pt-safe-header mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 pb-3 sm:gap-4 sm:px-6 sm:pb-4">
        <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
          <img src="/pwa-192x192.png" alt="BORINA PERSONAL FINANCE PRO" className="h-8 w-8 shrink-0 rounded-lg shadow-xs" />
          <span className="truncate font-display text-xs font-bold tracking-tight text-slate-900 sm:text-base dark:text-white">
            BORINA PERSONAL FINANCE PRO
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <PWAInstallButton lang={lang} compact />
          <button
            type="button"
            onClick={cycleTheme}
            title={`រូបរាង៖ ${themePref === 'dark' ? 'ងងឹត' : themePref === 'light' ? 'ភ្លឺ' : 'តាមប្រព័ន្ធ'}`}
            aria-label="ប្តូរពណ៌ផ្ទៃ"
            className="inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-[#131C31] dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
          >
            {themePref === 'dark' ? (
              <Moon className="h-4 w-4" />
            ) : themePref === 'light' ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Monitor className="h-4 w-4" />
            )}
          </button>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl grid-cols-1 items-stretch gap-6 px-4 py-4 sm:gap-8 sm:px-6 sm:py-8 lg:grid-cols-12 lg:gap-10 lg:py-12">
        <section className="order-2 flex flex-col justify-between lg:order-1 lg:col-span-6 lg:pr-6">
          <div>
            <p className="text-xs font-semibold tracking-wide text-teal-700 dark:text-amber-300">
              ដុល្លារ ($) · រៀល (៛) · ម៉ោងភ្នំពេញ · Cloud Sync
            </p>
            <h1 className="mt-2.5 max-w-xl font-display text-xl font-bold leading-snug text-slate-900 dark:text-white sm:mt-3 sm:text-3xl">
              គ្រប់គ្រងហិរញ្ញវត្ថុផ្ទាល់ខ្លួនពេញលេញជាភាសាខ្មែរ។
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:mt-4 sm:text-base">
              {t(lang, 'shortTagline')}
            </p>

            <div className="mt-8 divide-y divide-slate-200 border-y border-slate-200 dark:divide-slate-800 dark:border-slate-800">
              <div className="flex items-start gap-3 py-4">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-teal-700 dark:text-emerald-400" />
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                    ភាពឯកជនដាច់ដោយឡែកសម្រាប់អ្នកប្រើម្នាក់ៗ
                  </h2>
                  <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
                    {t(lang, 'privacyNotice')}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 py-4">
                <Lock className="mt-0.5 h-5 w-5 shrink-0 text-teal-700 dark:text-emerald-400" />
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                    គណនាទឹកប្រាក់ច្បាស់លាស់ទាំងដុល្លារ និងរៀល
                  </h2>
                  <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
                    គ្រប់គ្រងថ្លៃសាំង ចំណាយប្រចាំថ្ងៃ ដំណើរកម្សាន្ត ប្រាក់ខែ វិក្កយបត្រ ប្រាក់សន្សំ និងបំណុល។
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 py-4">
                <KeyRound className="mt-0.5 h-5 w-5 shrink-0 text-teal-700 dark:text-emerald-400" />
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                    ដំឡើងជាកម្មវិធីលើទូរសព្ទ និងសមកាលកម្មលើ Cloud
                  </h2>
                  <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
                    ដំឡើងបានលើ iPhone, iPad, Android និងកុំព្យូទ័រ ដោយរក្សាទុកទិន្នន័យលើ Cloud។
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2.5 sm:gap-3">
              <PWAInstallButton lang={lang} label="ដាក់ Shortcut លើអេក្រង់ទូរសព្ទ" />
              <button
                type="button"
                onClick={() => setShowVideoModal(true)}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-teal-700/30 bg-teal-50 px-3.5 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-100 dark:border-amber-400/30 dark:bg-amber-950/30 dark:text-amber-300 dark:hover:bg-amber-950/50 cursor-pointer"
              >
                <PlayCircle className="h-4 w-4 shrink-0" />
                <span>មើលវីដេអូណែនាំរបៀបប្រើ (១ នាទី)</span>
              </button>
              <a
                href="/tutorials/borina-finance-guide-km.mp4"
                download="BORINA-Finance-Pro-Guide-KM.mp4"
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#131C31] dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Download className="h-3.5 w-3.5" />
                <span>ទាញយកវីដេអូ (.mp4)</span>
              </a>
            </div>
          </div>
        </section>

        <section className="order-1 lg:order-2 lg:col-span-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-8 dark:border-slate-800 dark:bg-[#131C31]">
            {pendingVerificationUser ? (
              <div>
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-emerald-950 dark:text-emerald-300">
                  <MailCheck className="h-5 w-5" />
                </div>
                <h2 className="mt-4 font-display text-xl font-bold text-slate-900 dark:text-white">
                  សូមផ្ទៀងផ្ទាត់អ៊ីមែលរបស់អ្នក
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  សូមចុចលើតំណភ្ជាប់ផ្ទៀងផ្ទាត់ដែលបានផ្ញើទៅ{' '}
                  <span className="font-mono font-semibold">{pendingVerificationUser.email}</span>{' '}
                  មុនពេលចូលប្រើទិន្នន័យហិរញ្ញវត្ថុឯកជនរបស់អ្នក។
                </p>

                {error && (
                  <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
                    {error}
                  </div>
                )}
                {infoMessage && (
                  <div className="mt-4 flex items-start gap-2 rounded-xl border border-teal-200 bg-teal-50 p-3 text-xs text-teal-900 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-200">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{infoMessage}</span>
                  </div>
                )}

                <div className="mt-6 flex flex-col gap-3">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={async () => {
                      setLoading(true);
                      try {
                        await onVerificationRefreshed();
                      } finally {
                        setLoading(false);
                      }
                    }}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 dark:bg-amber-400 dark:text-slate-950 dark:hover:bg-amber-300 cursor-pointer"
                  >
                    <RefreshCw className="h-4 w-4" />
                    <span>ខ្ញុំបានផ្ទៀងផ្ទាត់រួចហើយ — ចូលបន្ត</span>
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleResendVerification}
                    className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    ផ្ញើអ៊ីមែលផ្ទៀងផ្ទាត់ម្តងទៀត
                  </button>
                  <button
                    type="button"
                    onClick={() => void signOut(auth)}
                    className="text-center text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
                  >
                    {t(lang, 'signOut')}
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-[#0B1220]">
                  {(['signin', 'signup', 'reset'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        setMode(m);
                        setError(null);
                        setInfoMessage(null);
                      }}
                      className={`min-h-[40px] min-w-0 rounded-lg px-1.5 py-1.5 text-center text-[11px] leading-snug font-semibold transition-colors sm:px-2 sm:text-xs cursor-pointer ${
                        mode === m
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1E293B] dark:text-white'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                      }`}
                    >
                      {m === 'signin'
                        ? t(lang, 'signIn')
                        : m === 'signup'
                          ? t(lang, 'signUp')
                          : t(lang, 'resetPassword')}
                    </button>
                  ))}
                </div>

                <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                  {mode === 'signup' && (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                          {t(lang, 'displayNameLabel')}
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={80}
                          value={displayName}
                          onChange={(e) => setDisplayName(e.target.value)}
                          placeholder="បូរីណា"
                          className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-teal-700 dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                          {t(lang, 'currencyLabel')}
                        </label>
                        <select
                          value={preferredCurrency}
                          onChange={(e) => onPreferredCurrencyChange(e.target.value as CurrencyCode)}
                          className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-teal-700 dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
                        >
                          <option value="USD">ដុល្លារ USD ($)</option>
                          <option value="KHR">រៀល KHR (៛)</option>
                        </select>
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      {t(lang, 'emailLabel')}
                    </label>
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-teal-700 dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
                    />
                  </div>

                  {mode !== 'reset' && (
                    <div>
                      <div className="flex items-center justify-between">
                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                          {t(lang, 'passwordLabel')}
                        </label>
                        {mode === 'signin' && (
                          <button
                            type="button"
                            onClick={() => setMode('reset')}
                            className="text-xs font-medium text-teal-700 hover:underline dark:text-amber-300 cursor-pointer"
                          >
                            {t(lang, 'forgotPassword')}
                          </button>
                        )}
                      </div>
                      <div className="relative mt-1.5">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          minLength={6}
                          autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••••"
                          className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 pr-11 text-sm text-slate-900 outline-none focus:border-teal-700 dark:border-slate-700 dark:bg-[#0B1220] dark:text-white"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={showPassword ? 'លាក់ពាក្យសម្ងាត់' : 'បង្ហាញពាក្យសម្ងាត់'}
                          className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 hover:text-slate-800 dark:text-slate-400 cursor-pointer"
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  {error && (
                    <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs leading-relaxed text-red-800 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
                      <p>{error}</p>
                      {emailProviderDisabledHint && (
                        <p className="mt-1.5 font-medium">
                          Firebase Console → Authentication → Sign-in method → Email/Password → Enable
                        </p>
                      )}
                      {unauthorizedDomainHint && currentHost && (
                        <div className="mt-2 space-y-1.5 rounded-lg bg-white/80 p-2.5 text-[11px] text-slate-800 dark:bg-slate-900/80 dark:text-slate-200">
                          <p className="font-medium">
                            Firebase Console → Authentication → Settings → Authorized domains → Add domain៖
                          </p>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <code className="break-all font-mono font-semibold text-teal-800 dark:text-amber-300">
                              {currentHost}
                            </code>
                            <button
                              type="button"
                              onClick={() => {
                                void navigator.clipboard?.writeText(currentHost);
                                setCopiedDomain(true);
                                setTimeout(() => setCopiedDomain(false), 2000);
                              }}
                              className="rounded-md bg-teal-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-teal-800 dark:bg-amber-400 dark:text-slate-950 cursor-pointer"
                            >
                              {copiedDomain ? 'បានចម្លង!' : 'ចម្លងឈ្មោះដែន'}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {infoMessage && (
                    <div className="flex items-start gap-2 rounded-xl border border-teal-200 bg-teal-50 p-3 text-xs leading-relaxed text-teal-900 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-200">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{infoMessage}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 disabled:opacity-60 dark:bg-amber-400 dark:text-slate-950 dark:hover:bg-amber-300 cursor-pointer"
                  >
                    <span>
                      {mode === 'signin'
                        ? t(lang, 'signIn')
                        : mode === 'signup'
                          ? t(lang, 'signUp')
                          : t(lang, 'sendResetLink')}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>

                <div className="my-5 flex items-center gap-3">
                  <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                  <span className="text-xs text-slate-400">ឬ</span>
                  <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                </div>

                <button
                  type="button"
                  disabled={loading}
                  onClick={handleGoogleSignIn}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-[#0B1220] dark:text-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                    />
                  </svg>
                  <span>{t(lang, 'continueWithGoogle')}</span>
                </button>
              </>
            )}
          </div>
        </section>
      </main>

      {showVideoModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/80 p-0 sm:p-4 backdrop-blur-xs">
          <div className="pb-safe modal-sheet-scroll w-full max-w-3xl overflow-y-auto rounded-t-3xl sm:rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-2xl dark:border-slate-800 dark:bg-[#131C31]">
            <div className="flex items-center justify-between gap-2 pb-3">
              <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                វីដេអូណែនាំរបៀបប្រើប្រាស់កម្មវិធី
              </h3>
              <button
                type="button"
                onClick={() => setShowVideoModal(false)}
                aria-label="បិទ"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="aspect-video w-full overflow-hidden rounded-xl bg-[#0B1220]">
              <video
                controls
                autoPlay
                playsInline
                poster="/tutorials/tutorial-poster.png"
                className="h-full w-full object-contain"
              >
                <source src="/tutorials/borina-finance-guide-km.mp4" type="video/mp4" />
              </video>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
              <span>ចូលគណនីរួច ចូល «មេរៀន និងវីដេអូ» ដើម្បីមើលជំហានលម្អិតទាំង ៦។</span>
              <a
                href="/tutorials/borina-finance-guide-km.mp4"
                download="BORINA-Finance-Pro-Guide-KM.mp4"
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-teal-700 px-3 font-semibold text-white hover:bg-teal-800 dark:bg-amber-400 dark:text-slate-950"
              >
                <Download className="h-3.5 w-3.5" />
                <span>ទាញយកវីដេអូ (.mp4)</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
