import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  ExternalLink,
  Laptop,
  MoreVertical,
  PlusSquare,
  QrCode,
  Share,
  Smartphone,
  X,
} from 'lucide-react';
import { DevicePlatformHint, usePWAInstall } from '../hooks/usePWAInstall';
import { LanguageCode } from '../types/finance';
import { t } from '../lib/i18n';
import { AppQRCode } from './AppQRCode';

interface PWAInstallButtonProps {
  lang?: LanguageCode;
  compact?: boolean;
  fullWidth?: boolean;
  label?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  lang = 'km',
  compact = false,
  fullWidth = false,
  label,
}) => {
  const {
    isInstallable,
    isInstalled,
    isEmbeddedIframe,
    isInAppBrowser,
    isSamsungBrowser,
    isMac,
    platformHint,
    installUrl,
    install,
  } = usePWAInstall();

  const [showModal, setShowModal] = useState(false);
  const [activeTab, setActiveTab] = useState<DevicePlatformHint>(platformHint);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    setActiveTab(platformHint);
  }, [platformHint]);

  if (isInstalled) {
    return null;
  }

  const handlePrimaryClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        setShowModal(true);
      }
      return;
    }
    setShowModal(true);
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(installUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      // Clipboard API unavailable
    }
  };

  const buttonText =
    label ||
    (isInstallable
      ? t(lang, 'installApp')
      : compact
        ? 'ដំឡើង Shortcut'
        : 'ដំឡើង App Shortcut (ទូរសព្ទ & កុំព្យូទ័រ)');

  return (
    <>
      <button
        type="button"
        onClick={() => void handlePrimaryClick()}
        aria-label="ដំឡើងកម្មវិធីជា Shortcut លើទូរសព្ទ និងកុំព្យូទ័រ"
        className={`inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-xl font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          fullWidth
            ? 'w-full min-h-[42px] px-3.5 py-2 text-xs'
            : 'min-h-[36px] sm:min-h-[38px] px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs'
        } ${
          isInstallable
            ? 'border border-teal-700/20 bg-teal-700 text-white hover:bg-teal-800 dark:border-amber-400/20 dark:bg-amber-400 dark:text-slate-950 dark:hover:bg-amber-300'
            : 'border border-teal-700/30 bg-teal-50 text-teal-800 hover:bg-teal-100 dark:border-amber-400/30 dark:bg-amber-950/30 dark:text-amber-300 dark:hover:bg-amber-950/50'
        }`}
      >
        {isInstallable ? (
          <Download className="h-3.5 w-3.5 shrink-0" />
        ) : (
          <Smartphone className="h-3.5 w-3.5 shrink-0" />
        )}
        <span>{buttonText}</span>
      </button>

      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/65 p-0 sm:p-4 backdrop-blur-xs"
          onClick={() => setShowModal(false)}
        >
          <div
            className="pb-safe modal-sheet-scroll w-full max-w-xl overflow-y-auto rounded-t-3xl sm:rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-2xl dark:border-slate-800 dark:bg-[#131C31]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-300 dark:bg-slate-700 sm:hidden" />

            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <img
                  src="/pwa-192x192.png"
                  alt="BORINA PERSONAL FINANCE PRO Icon"
                  className="h-14 w-14 shrink-0 rounded-2xl shadow-md ring-1 ring-slate-200 dark:ring-slate-700"
                />
                <div className="min-w-0">
                  <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                    ដំឡើង App Shortcut លើទូរសព្ទ និងកុំព្យូទ័រ
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    BorinaPro · ប្រើបានគ្រប់ទូរសព្ទ (iPhone, Samsung, Xiaomi, Vivo, Oppo) និង PC/Mac
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                aria-label="បិទ"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isEmbeddedIframe && (
              <div className="mt-4 rounded-xl border border-teal-300 bg-teal-50 p-3.5 text-xs leading-relaxed text-teal-950 dark:border-teal-600/40 dark:bg-teal-950/35 dark:text-teal-100">
                <p className="font-semibold">
                  អ្នកកំពុងបើកក្នុងផ្ទាំង Preview — សូមបើកតំណផ្ទាល់ដើម្បីដំឡើង Shortcut
                </p>
                <p className="mt-1 opacity-90">
                  កម្មវិធីរុករកអនុញ្ញាតឱ្យដំឡើង Shortcut លើអេក្រង់ទូរសព្ទ ឬកុំព្យូទ័រ លុះត្រាតែបើកតំណផ្ទាល់ក្រៅផ្ទាំង Preview។
                </p>
                <a
                  href={installUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2.5 inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 dark:bg-amber-400 dark:text-slate-950"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>បើកតំណផ្ទាល់ក្រៅផ្ទាំង Preview ដើម្បីដំឡើង</span>
                </a>
              </div>
            )}

            {isInAppBrowser && (
              <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-950 dark:border-amber-500/40 dark:bg-amber-950/35 dark:text-amber-200">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  <div>
                    <p className="font-semibold">
                      អ្នកកំពុងបើកក្នុងកម្មវិធីផ្ញើសារ (Telegram / Facebook / Messenger)
                    </p>
                    <p className="mt-1">
                      សូមចុចម៉ឺនុយ (⋮ ឬ ⋯) រួចជ្រើស <strong>Open in Safari / Chrome</strong> ឬចម្លងតំណខាងក្រោមទៅបើកក្នុង Browser ទូរសព្ទ។
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="mt-4 grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-[#0B1220]">
              {(
                [
                  { id: 'android', label: 'Android គ្រប់ម៉ាក' },
                  { id: 'ios', label: 'iPhone / iPad' },
                  { id: 'desktop', label: 'កុំព្យូទ័រ PC / Mac' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-[38px] rounded-lg px-2 py-1.5 text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer ${
                    activeTab === tab.id
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1E293B] dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {activeTab === 'android' && (
              <div className="mt-4 space-y-3">
                {isInstallable && (
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await install();
                      if (ok) setShowModal(false);
                    }}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 dark:bg-amber-400 dark:text-slate-950 cursor-pointer"
                  >
                    <Download className="h-4 w-4" />
                    <span>ចុចដំឡើង App Shortcut ឥឡូវនេះ (1-Tap)</span>
                  </button>
                )}

                <ol className="space-y-2.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                  <li className="flex items-start gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-teal-50 text-xs font-bold text-teal-800 dark:bg-teal-950 dark:text-teal-300">
                      ១
                    </span>
                    <span>
                      {isSamsungBrowser ? (
                        <>
                          ក្នុង <strong>Samsung Internet</strong> ចុចប៊ូតុងម៉ឺនុយ (<strong>≡</strong>) នៅផ្នែកខាងក្រោមស្តាំ។
                        </>
                      ) : (
                        <>
                          បើកក្នុង <strong>Chrome</strong>, <strong>Samsung Internet</strong>, <strong>Edge</strong>, <strong>Mi Browser</strong> ឬ Browser លើទូរសព្ទ Android ណាមួយក៏បាន។
                        </>
                      )}
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-teal-50 text-xs font-bold text-teal-800 dark:bg-teal-950 dark:text-teal-300">
                      ២
                    </span>
                    <span>
                      ចុចម៉ឺនុយ{' '}
                      <MoreVertical className="inline h-4 w-4 text-teal-700 dark:text-amber-300" />{' '}
                      រួចជ្រើស <strong>Install app</strong> ឬ <strong>Add to Home screen</strong> (Samsung ចុច <strong>Add page to → Home screen</strong>)។
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-teal-50 text-xs font-bold text-teal-800 dark:bg-teal-950 dark:text-teal-300">
                      ៣
                    </span>
                    <span>
                      ចុច <strong>Install / Add</strong> — រូប Icon <strong>BorinaPro</strong> នឹងស្ថិតលើអេក្រង់ដើមទូរសព្ទ ហើយបើកពេញអេក្រង់ដូច App ដើម។
                    </span>
                  </li>
                </ol>
              </div>
            )}

            {activeTab === 'ios' && (
              <div className="mt-4 space-y-3">
                <ol className="space-y-2.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                  <li className="flex items-start gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-teal-50 text-xs font-bold text-teal-800 dark:bg-teal-950 dark:text-teal-300">
                      ១
                    </span>
                    <span>
                      បើកតំណខាងក្រោមក្នុង <strong>Safari</strong> (ឬ Chrome លើ iOS 16.4+)។
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-teal-50 text-xs font-bold text-teal-800 dark:bg-teal-950 dark:text-teal-300">
                      ២
                    </span>
                    <span>
                      ចុចប៊ូតុង <Share className="inline h-4 w-4 text-teal-700 dark:text-amber-300" />{' '}
                      <strong>ចែករំលែក (Share)</strong> នៅខាងក្រោម (Safari) ឬខាងលើស្តាំ (Chrome)។
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-teal-50 text-xs font-bold text-teal-800 dark:bg-teal-950 dark:text-teal-300">
                      ៣
                    </span>
                    <span>
                      អូសចុះក្រោម រួចចុច{' '}
                      <PlusSquare className="inline h-4 w-4 text-teal-700 dark:text-amber-300" />{' '}
                      <strong>Add to Home Screen</strong> → ចុច <strong>Add</strong> ជាការស្រេច។
                    </span>
                  </li>
                </ol>
              </div>
            )}

            {activeTab === 'desktop' && (
              <div className="mt-4 space-y-3 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                {isInstallable && (
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await install();
                      if (ok) setShowModal(false);
                    }}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 dark:bg-amber-400 dark:text-slate-950 cursor-pointer"
                  >
                    <Download className="h-4 w-4" />
                    <span>ដំឡើង Shortcut លើកុំព្យូទ័រឥឡូវនេះ (1-Tap)</span>
                  </button>
                )}
                <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-[#0B1220]">
                  <Laptop className="mt-0.5 h-5 w-5 shrink-0 text-teal-700 dark:text-amber-300" />
                  <div className="space-y-1.5 leading-relaxed">
                    <p>
                      <strong>Windows / Mac (Chrome ឬ Edge)៖</strong> ចុចរូបសញ្ញាដំឡើងនៅចុងរបារអាសយដ្ឋានខាងលើ ឬចូលម៉ឺនុយ (⋮) → <strong>Cast, save, and share → Install page as app / Create shortcut (Open as window)</strong> ដើម្បីដាក់ Shortcut លើ Desktop និង Start Menu។
                    </p>
                    {isMac && (
                      <p>
                        <strong>Mac Safari៖</strong> ចូលម៉ឺនុយខាងលើ <strong>File → Add to Dock...</strong> ដើម្បីដាក់កម្មវិធីលើ Dock របស់ Mac។
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* QR Code + Direct Share Link */}
            <div className="mt-5 flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-[#0B1220]">
              <div className="flex justify-center sm:justify-start">
                <AppQRCode url={installUrl} size={112} />
              </div>
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
                  <QrCode className="h-3.5 w-3.5 text-teal-700 dark:text-amber-300 shrink-0" />
                  <span>ស្កេន QR Code ដើម្បីបើក និងដំឡើងលើទូរសព្ទគ្រប់ប្រភេទ</span>
                </div>
                <p className="truncate font-mono text-[11px] text-slate-600 dark:text-slate-400">
                  {installUrl}
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCopyUrl()}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-slate-900 px-3 text-[11px] font-semibold text-white hover:bg-slate-800 dark:bg-teal-700 dark:hover:bg-teal-600 cursor-pointer"
                  >
                    {copiedLink ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copiedLink ? 'បានចម្លង!' : 'ចម្លងតំណ'}</span>
                  </button>
                  <a
                    href={installUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#131C31] dark:text-slate-200"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>បើកតំណផ្ទាល់</span>
                  </a>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="mt-4 w-full min-h-[44px] rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
            >
              បិទផ្ទាំងនេះ
            </button>
          </div>
        </div>
      )}
    </>
  );
};
