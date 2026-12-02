import React, { useState } from 'react';
import {
  Check,
  Copy,
  Database,
  Download,
  ExternalLink,
  FileArchive,
  Laptop,
  PlusSquare,
  Share,
  ShieldCheck,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { PWAInstallButton } from './PWAInstallButton';
import { AppQRCode } from './AppQRCode';

export const InstallDistributionView: React.FC = () => {
  const { isInstallable, isInstalled, installUrl, install } = usePWAInstall();
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState(false);

  const publicUrl = installUrl;

  const copyText = async (value: string, which: 'url' | 'cmd') => {
    try {
      await navigator.clipboard.writeText(value);
      if (which === 'url') {
        setCopiedUrl(true);
        setTimeout(() => setCopiedUrl(false), 2000);
      } else {
        setCopiedCmd(true);
        setTimeout(() => setCopiedCmd(false), 2000);
      }
    } catch {
      // Clipboard blocked
    }
  };

  const windowsBuildCmd =
    'npm install && npm run build && cd desktop && npm install && npm run build:win';

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131C31]">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="hidden sm:block shrink-0">
              <AppQRCode url={publicUrl} size={104} />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                តំណភ្ជាប់ HTTPS សាធារណៈ និង QR Code សម្រាប់ដំឡើងកម្មវិធី
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                ស្កេន QR Code ឬចែករំលែកតំណ HTTPS នេះទៅអ្នកដទៃដើម្បីដំឡើង Shortcut លើទូរសព្ទគ្រប់ប្រភេទ និងកុំព្យូទ័រ។ អ្នកប្រើម្នាក់ៗមានគណនីឯកជនដាច់ដោយឡែក។
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void copyText(publicUrl, 'url')}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedUrl ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              <span>{copiedUrl ? 'បានចម្លងតំណ' : 'ចម្លងតំណដំឡើង'}</span>
            </button>
            <a
              href={publicUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0B1220] dark:text-slate-200"
            >
              <ExternalLink className="h-4 w-4" />
              <span>បើកតំណផ្ទាល់</span>
            </a>
          </div>
        </div>
        <div className="mt-4 flex flex-col items-center gap-3 sm:hidden">
          <AppQRCode url={publicUrl} size={136} />
        </div>
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 font-mono text-xs text-slate-700 break-all dark:border-slate-800 dark:bg-[#0B1220] dark:text-slate-300">
          {publicUrl}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Android / Desktop PWA */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131C31]">
          <div className="flex items-center gap-3.5">
            <img
              src="/pwa-192x192.png"
              alt="BorinaPro Icon"
              className="h-12 w-12 shrink-0 rounded-2xl shadow-sm ring-1 ring-slate-200 dark:ring-slate-700"
            />
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                កម្មវិធីទូរសព្ទ Android និងកុំព្យូទ័រ (PWA)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                បើកពេញអេក្រង់ · ប្រើបានពេលគ្មានអ៊ីនធឺណិត · រូប Icon ថ្មីស្អាត
              </p>
            </div>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            គាំទ្រទូរសព្ទ Android គ្រប់ប្រភេទ (Chrome, Samsung Internet, Xiaomi, Vivo, Oppo, Huawei, Edge) ដោយចុចដាក់ជា Shortcut លើអេក្រង់ដើម។
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            {isInstalled ? (
              <p className="text-xs font-medium text-teal-700 dark:text-teal-400">
                កំពុងដំណើរការក្នុងទម្រង់កម្មវិធីដែលបានដំឡើងលើឧបករណ៍នេះ។
              </p>
            ) : isInstallable ? (
              <button
                type="button"
                onClick={() => void install()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 dark:bg-amber-400 dark:text-slate-950 cursor-pointer"
              >
                <Download className="h-4 w-4" />
                <span>ដំឡើងកម្មវិធីឥឡូវនេះ</span>
              </button>
            ) : (
              <PWAInstallButton label="មើលវិធីដាក់ Shortcut លើទូរសព្ទគ្រប់ប្រភេទ" />
            )}
          </div>
        </div>

        {/* iOS Safari */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131C31]">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200">
              <PlusSquare className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                សម្រាប់ iPhone និង iPad (Safari)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                រូបតំណាង Apple 180×180 · បើកពេញអេក្រង់
              </p>
            </div>
          </div>

          <ol className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
            <li>
              ១. បើកតំណ HTTPS ក្នុងកម្មវិធី <strong>Safari</strong> លើ iPhone ឬ iPad។
            </li>
            <li>
              ២. ចុចប៊ូតុង <Share className="inline h-4 w-4 text-teal-700 dark:text-teal-400" />{' '}
              <strong>Share</strong> នៅផ្នែកខាងក្រោម ឬខាងលើនៃ Safari។
            </li>
            <li>
              ៣. អូសចុះក្រោម ចុច <strong>Add to Home Screen</strong> រួចចុច <strong>Add</strong>។
            </li>
          </ol>
        </div>

        {/* Complete Source & Migrations ZIP */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131C31]">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-950 dark:text-teal-400">
              <FileArchive className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                កញ្ចប់កូដដើមពេញលេញ (ZIP)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                React PWA · Electron Desktop · Supabase SQL · Firestore Rules
              </p>
            </div>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            ទាញយកឯកសារ ZIP ដែលមានកូដកម្មវិធីពេញលេញ PWA, គម្រោង Windows Electron, តារាង Supabase PostgreSQL និងឯកសារណែនាំដំឡើង។
          </p>

          <div className="mt-5">
            <a
              href="/downloads/clearledger-distribution.zip"
              download="borina-finance-pro-distribution.zip"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
            >
              <Download className="h-4 w-4" />
              <span>ទាញយកកញ្ចប់ ZIP</span>
            </a>
          </div>
        </div>

        {/* Windows Desktop Installer */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131C31]">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200">
              <Laptop className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                កម្មវិធីដំឡើងលើ Windows (.exe)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Electron + NSIS · ផ្លូវកាត់លើ Desktop និង Start Menu · អាច Uninstall បាន
              </p>
            </div>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            ថត <code className="font-mono text-xs">desktop/</code> ក្នុងកញ្ចប់ ZIP មានកូដ Electron, រូបតំណាង <code className="font-mono text-xs">build/icon.ico</code> និង NSIS សម្រាប់បង្កើតឯកសារ <code className="font-mono text-xs">.exe</code> លើម៉ាស៊ីន Windows តាមពាក្យបញ្ជា៖
          </p>

          <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-700 dark:border-slate-800 dark:bg-[#0B1220] dark:text-slate-300">
            <span className="truncate">{windowsBuildCmd}</span>
            <button
              type="button"
              onClick={() => void copyText(windowsBuildCmd, 'cmd')}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="ចម្លងពាក្យបញ្ជា"
            >
              {copiedCmd ? (
                <Check className="h-3.5 w-3.5 text-teal-700" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131C31]">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-teal-700 dark:text-teal-400" />
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              ការការពារទិន្នន័យលើ Cloud និង Supabase SQL Migration
            </h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              ប្រព័ន្ធសមកាលកម្មលើ Cloud ប្រើ Firebase Auth និង Cloud Firestore ជាមួយច្បាប់សុវត្ថិភាពឯកជនសម្រាប់ម្ចាស់គណនីផ្ទាល់ (<code className="font-mono text-xs">firestore.rules</code>)។ អ្នកគ្រប់គ្រងប្រព័ន្ធមិនអាចមើលសមតុល្យ ឬប្រតិបត្តិការឯកជនរបស់អ្នកប្រើប្រាស់បានទេ។
            </p>
            <div className="mt-3 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Database className="h-3.5 w-3.5" />
              <span>គ្មាន Service-Role Key នៅផ្នែក Client · ត្រូវការផ្ទៀងផ្ទាត់អ៊ីមែលជាមុន</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
