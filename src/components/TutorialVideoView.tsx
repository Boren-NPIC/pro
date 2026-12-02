import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Circle,
  Download,
  Play,
  PlayCircle,
  Smartphone,
} from 'lucide-react';

export type GuideTargetSection =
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
  | 'settings';

interface LessonModule {
  id: string;
  numberKh: string;
  title: string;
  durationLabel: string;
  startSec: number;
  summary: string;
  steps: string[];
  tip: string;
  actions: { label: string; target: GuideTargetSection }[];
}

const LESSONS: LessonModule[] = [
  {
    id: 'lesson-1',
    numberKh: 'មេរៀនទី ១',
    title: 'ចូលគណនី និងបង្កើតកាបូបលុយដំបូង',
    durationLabel: '០:០០ – ០:១០',
    startSec: 0,
    summary:
      'ចាប់ផ្តើមដោយបង្កើតគណនីឯកជនផ្ទាល់ខ្លួន និងបន្ថែមកាបូបលុយសុទ្ធ ឬគណនីធនាគារ (ABA, អេស៊ីលីដា, វីង) ដើម្បីឱ្យប្រព័ន្ធគណនាសមតុល្យបានត្រឹមត្រូវ។',
    steps: [
      'បង្កើតគណនីថ្មីដោយប្រើអ៊ីមែល និងពាក្យសម្ងាត់ផ្ទាល់ខ្លួន ឬចុច «បន្តជាមួយ Google»។',
      'នៅក្នុងម៉ឺនុយខាងឆ្វេង ចុច «គ្រប់គ្រងកាបូបលុយ» ឬបង្កើតគណនីដំបូងពីផ្ទាំងគ្រប់គ្រង។',
      'បញ្ចូលឈ្មោះគណនី (ឧ. កាបូបលុយសុទ្ធ ឬ ABA) ព្រមទាំងសមតុល្យចាប់ផ្តើមជាដុល្លារ ($) និងរៀល (៛)។',
      'ចូលទៅ «ការកំណត់» ដើម្បីកែប្រែអត្រាប្តូរប្រាក់ប្រចាំថ្ងៃ (ឧ. ១ ដុល្លារ = ៤,០៥០ រៀល) និងរូបិយប័ណ្ណគោល។',
    ],
    tip: 'ទិន្នន័យរបស់គណនីនីមួយៗត្រូវបានការពារដាច់ដោយឡែក។ អ្នកដទៃ និង Admin មិនអាចមើលសមតុល្យរបស់អ្នកបានឡើយ។',
    actions: [
      { label: 'ទៅកាន់ផ្ទាំងគ្រប់គ្រង', target: 'dashboard' },
      { label: 'ទៅកាន់ការកំណត់', target: 'settings' },
    ],
  },
  {
    id: 'lesson-2',
    numberKh: 'មេរៀនទី ២',
    title: 'កត់ត្រាប្រតិបត្តិការរហ័ស ថ្លៃសាំង និងចំណាយប្រចាំថ្ងៃ',
    durationLabel: '០:១០ – ០:២០',
    startSec: 10.1,
    summary:
      'កត់ត្រារាល់ការចំណាយលើអាហារ កាហ្វេ ទិញទំនិញ និងចាក់សាំងឡាន/ម៉ូតូដាច់ដោយឡែកពីគ្នា ដោយដកចេញពីថវិកាប្រចាំខែដោយស្វ័យប្រវត្តិ។',
    steps: [
      'ចុចប៊ូតុង «+ កត់ត្រាប្រតិបត្តិការ» (ឬប៊ូតុង + ខាងក្រោមស្តាំលើទូរសព្ទ)។',
      'ជ្រើស «ចំណាយ» «ចំណូល» ឬ «ផ្ទេរប្រាក់» រួចជ្រើសផ្នែក (ចំណាយប្រចាំថ្ងៃ, ថ្លៃសាំង, ទិញទំនិញ, ដើរលេង)។',
      'នៅក្នុងផ្នែក «ចំណាយថ្លៃសាំង» អ្នកអាចកំណត់ថវិកាប្រចាំខែ (ឧ. $30) ឬជ្រើស «គ្មានដែនកំណត់» ហើយបំបែករវាងសាំងឡាន និងសាំងម៉ូតូ។',
      'អ្នកអាចថត ឬភ្ជាប់រូបភាពវិក្កយបត្រទុកជាភស្តុតាង មុនពេលចុច «រក្សាទុកប្រតិបត្តិការ»។',
    ],
    tip: 'ប្រសិនបើអ្នកមិនទាន់មានកាបូបលុយនៅឡើយ អ្នកអាចចុចប៊ូតុង «បង្កើតកាបូបលុយសុទ្ធ ($0)» នៅក្នុងផ្ទាំងកត់ត្រាផ្ទាល់តែម្តង។',
    actions: [
      { label: 'ទៅកាន់ចំណាយថ្លៃសាំង', target: 'fuel' },
      { label: 'ទៅកាន់ចំណាយប្រចាំថ្ងៃ', target: 'daily' },
    ],
  },
  {
    id: 'lesson-3',
    numberKh: 'មេរៀនទី ៣',
    title: 'គម្រោងដើរលេង ចំណូលបន្ថែម និងប្រាក់ខែស្វ័យប្រវត្តិ',
    durationLabel: '០:២០ – ០:៣០',
    startSec: 20.1,
    summary:
      'រៀបចំគម្រោងថវិកាសម្រាប់ដំណើរកម្សាន្តនីមួយៗ កត់ត្រាចំណូលក្រៅម៉ោង និងបើកមុខងារបញ្ចូលប្រាក់ខែប្រចាំខែដោយស្វ័យប្រវត្តិ។',
    steps: [
      'ចូល «ចំណាយដើរលេង» ដើម្បីបង្កើតគម្រោងដំណើរកម្សាន្តថ្មី កំណត់កាលបរិច្ឆេទ និងថវិកាសរុប រួចកត់ត្រាថ្លៃសណ្ឋាគារ អាហារ និងសំបុត្រ។',
      'ចូល «ចំណូលបន្ថែម» ដើម្បីតាមដានចំណូលពីការលក់ កម្រៃជើងសារ និងការងារក្រៅម៉ោង។',
      'ចូល «ប្រាក់ខែប្រចាំខែ» បញ្ចូលចំនួនប្រាក់ខែ ថ្ងៃបើកប្រាក់ខែ (ឧ. ថ្ងៃទី ២៥) រួចបើកមុខងារបង្កើតដោយស្វ័យប្រវត្តិ។',
    ],
    tip: 'ប្រាក់ខែស្វ័យប្រវត្តិត្រូវបានការពារមិនឱ្យកត់ត្រាស្ទួនក្នុងខែតែមួយឡើយ ទោះបីអ្នកបើកកម្មវិធីច្រើនដងក៏ដោយ។',
    actions: [
      { label: 'ទៅកាន់ចំណាយដើរលេង', target: 'travel' },
      { label: 'ទៅកាន់ប្រាក់ខែប្រចាំខែ', target: 'salary' },
    ],
  },
  {
    id: 'lesson-4',
    numberKh: 'មេរៀនទី ៤',
    title: 'កំណត់ថវិកាប្រចាំខែ និងទទួលការជូនដំណឹង',
    durationLabel: '០:៣០ – ០:៤០',
    startSec: 30.1,
    summary:
      'គ្រប់គ្រងការចំណាយកុំឱ្យលើសគម្រោង ដោយកំណត់ដែនកំណត់ប្រចាំខែ និងទទួលការជូនដំណឹងភ្លាមៗពេលចំណាយជិតអស់។',
    steps: [
      'ចូលទៅកាន់ «ថវិកាប្រចាំខែ» រួចចុចបន្ថែមថវិកាសម្រាប់ខែបច្ចុប្បន្ន។',
      'ជ្រើសប្រភេទថវិកា (ថវិកាសរុប, ថ្លៃសាំង, ចំណាយប្រចាំថ្ងៃ ឬតាមប្រភេទដូចជា អាហារ/កាហ្វេ)។',
      'កំណត់ចំនួនទឹកប្រាក់អតិបរមា ឬធីក «គ្មានដែនកំណត់ (Unlimited)» ប្រសិនបើមិនចង់កំណត់ដែន។',
      'នៅពេលចំណាយឈានដល់ ៨០% ឬ ១០០% ប្រព័ន្ធនឹងបង្ហាញសញ្ញាព្រមានលើផ្ទាំងគ្រប់គ្រង និងទំព័រថវិកា។',
    ],
    tip: 'អ្នកអាចផ្លាស់ប្តូរខែនៅផ្នែកខាងលើនៃអេក្រង់ ដើម្បីពិនិត្យថវិកាខែមុនៗ ឬរៀបចំផែនការខែក្រោយ។',
    actions: [{ label: 'ទៅកាន់ថវិកាប្រចាំខែ', target: 'budgets' }],
  },
  {
    id: 'lesson-5',
    numberKh: 'មេរៀនទី ៥',
    title: 'ប្រាក់សន្សំ វិក្កយបត្រទឹក/ភ្លើង និងគ្រប់គ្រងបំណុល',
    durationLabel: '០:៤០ – ០:៥០',
    startSec: 40.1,
    summary:
      'សន្សំប្រាក់សម្រាប់គោលដៅអនាគត និងប្រាក់បម្រុងបន្ទាន់ តាមដានថ្ងៃបង់វិក្កយបត្រប្រចាំខែ និងកត់ត្រាបំណុលជំពាក់គេឬគេជំពាក់យើង។',
    steps: [
      'នៅ «ប្រាក់សន្សំ» បង្កើតគោលដៅសន្សំ ឬប្រាក់បម្រុងបន្ទាន់ រួចប្រើប៊ូតុង «ដាក់ប្រាក់» ឬ «ដកប្រាក់» ដើម្បីផ្ទេរលុយជាមួយកាបូបរបស់អ្នក។',
      'នៅ «វិក្កយបត្រ ទឹក/ភ្លើង» កត់ត្រាវិក្កយបត្រទឹក ភ្លើង អ៊ីនធឺណិត ថ្លៃជួល និងថ្ងៃដល់កំណត់ — ពេលបង់ប្រាក់រួច ចុច «បង់ប្រាក់រួច» ១ ដង ដើម្បីកាត់សមតុល្យដោយស្វ័យប្រវត្តិ។',
      'នៅ «គ្រប់គ្រងបំណុល» បំបែកដាច់ដោយឡែករវាង «បំណុលខ្ញុំជំពាក់គេ» និង «បំណុលគេជំពាក់ខ្ញុំ» ព្រមទាំងកត់ត្រាការសងរំលស់ជាដំណាក់កាល។',
    ],
    tip: 'អ្នកអាចចុច «ប្រវត្តិការសង» លើបំណុលនីមួយៗ ដើម្បីមើលកាលបរិច្ឆេទ និងចំនួនទឹកប្រាក់ដែលបានសងរួច។',
    actions: [
      { label: 'ទៅកាន់ប្រាក់សន្សំ', target: 'savings' },
      { label: 'ទៅកាន់វិក្កយបត្រ', target: 'bills' },
      { label: 'ទៅកាន់គ្រប់គ្រងបំណុល', target: 'debts' },
    ],
  },
  {
    id: 'lesson-6',
    numberKh: 'មេរៀនទី ៦',
    title: 'របាយការណ៍ Excel/PDF និងដំឡើង App លើទូរសព្ទ',
    durationLabel: '០:៥០ – ១:០០',
    startSec: 50.1,
    summary:
      'ពិនិត្យរបាយការណ៍លម្អិតប្រចាំថ្ងៃ ខែ ឆ្នាំ នាំចេញឯកសារទុកប្រើប្រាស់ និងដំឡើងកម្មវិធីនេះលើអេក្រង់ទូរសព្ទដូចកម្មវិធីពិតៗ។',
    steps: [
      'ចូល «របាយការណ៍» ដើម្បីមើលក្រាហ្វិកប្រៀបធៀបចំណូល និងចំណាយ ព្រមទាំងស្ថិតិតាមប្រភេទ។',
      'ចុចប៊ូតុង «នាំចេញ CSV», «នាំចេញ Excel (.xls)» ឬ «បោះពុម្ព / រក្សាទុក PDF» ដើម្បីរក្សាទុករបាយការណ៍។',
      'លើ Android Chrome ចុច «ដំឡើងកម្មវិធី» នៅរបារខាងលើ។ លើ iPhone/iPad បើកក្នុង Safari → ចុច Share → Add to Home Screen។',
      'អ្នកក៏អាចចូល «ការកំណត់» ដើម្បីទាញយកកញ្ចប់កូដ និងឯកសារដំឡើងសម្រាប់កុំព្យូទ័រ Windows ផងដែរ។',
    ],
    tip: 'បន្ទាប់ពីដំឡើងលើអេក្រង់ដើមរួច កម្មវិធីនឹងបើកពេញអេក្រង់ដោយគ្មានរបារកម្មវិធីរុករក និងអាចមើលទិន្នន័យចាស់ៗបានទោះគ្មានអ៊ីនធឺណិត។',
    actions: [
      { label: 'ទៅកាន់របាយការណ៍', target: 'reports' },
      { label: 'ទៅកាន់ការកំណត់ និងការដំឡើង', target: 'settings' },
    ],
  },
];

const COMPLETED_STORAGE_KEY = 'borina_tutorial_completed_v1';

interface TutorialVideoViewProps {
  onNavigateSection: (target: GuideTargetSection) => void;
}

export const TutorialVideoView: React.FC<TutorialVideoViewProps> = ({ onNavigateSection }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [activeLessonId, setActiveLessonId] = useState<string>(LESSONS[0].id);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [completedIds, setCompletedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(COMPLETED_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(COMPLETED_STORAGE_KEY, JSON.stringify(completedIds));
    } catch {
      // Ignore storage errors in private mode
    }
  }, [completedIds]);

  const jumpToTimestamp = (lesson: LessonModule) => {
    setActiveLessonId(lesson.id);
    const vid = videoRef.current;
    if (vid) {
      vid.currentTime = lesson.startSec;
      void vid.play().catch(() => {});
      vid.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  const handleVideoTimeUpdate = () => {
    const vid = videoRef.current;
    if (!vid) return;
    const t = vid.currentTime;
    setCurrentTime(t);
    const matching = [...LESSONS].reverse().find((l) => t >= l.startSec);
    if (matching && matching.id !== activeLessonId) {
      setActiveLessonId(matching.id);
    }
  };

  const toggleCompleted = (id: string) => {
    setCompletedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const activeLesson = LESSONS.find((l) => l.id === activeLessonId) || LESSONS[0];
  const progressPct = Math.round((completedIds.length / LESSONS.length) * 100);

  return (
    <div className="space-y-6">
      {/* Header Summary */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 md:flex-row md:items-center dark:border-slate-800 dark:bg-[#131C31]">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs font-semibold text-teal-700 dark:text-amber-300">
            <BookOpen className="h-4 w-4 shrink-0" />
            <span>មជ្ឈមណ្ឌលសិក្សា និងវីដេអូណែនាំប្រើប្រាស់</span>
          </div>
          <h2 className="mt-1 font-display text-lg font-bold text-slate-900 sm:text-xl dark:text-white">
            របៀបប្រើប្រាស់ BORINA PERSONAL FINANCE PRO
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
            ទស្សនាវីដេអូណែនាំរយៈពេល ១ នាទី ឬអនុវត្តតាមមេរៀនទាំង ៦ ជំហានខាងក្រោម។ ចុចលើជំពូកណាមួយដើម្បីលោតទៅកាន់វគ្គនោះភ្លាមៗ។
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <a
            href="/tutorials/borina-finance-guide-km.mp4"
            download="BORINA-Finance-Pro-Guide-KM.mp4"
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-800 dark:bg-amber-400 dark:text-slate-950 dark:hover:bg-amber-300"
          >
            <Download className="h-4 w-4" />
            <span>ទាញយកវីដេអូ (.mp4)</span>
          </a>
        </div>
      </div>

      {/* Main Video Player + Chapter Sidebar */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-[#0B1220] shadow-sm dark:border-slate-800">
            <div className="aspect-video w-full bg-[#0B1220]">
              <video
                ref={videoRef}
                controls
                playsInline
                preload="metadata"
                poster="/tutorials/tutorial-poster.png"
                onTimeUpdate={handleVideoTimeUpdate}
                className="h-full w-full object-contain"
              >
                <source src="/tutorials/borina-finance-guide-km.mp4" type="video/mp4" />
                កម្មវិធីរុករករបស់អ្នកមិនគាំទ្រការចាក់វីដេអូ HTML5 ទេ។
              </video>
            </div>
            <div className="flex flex-col justify-between gap-2 border-t border-slate-800 bg-[#0F172A] px-4 py-3 sm:flex-row sm:items-center">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-amber-300">
                  {activeLesson.numberKh} · {activeLesson.durationLabel}
                </p>
                <p className="truncate text-sm font-bold text-white">{activeLesson.title}</p>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-300 shrink-0">
                <span className="font-mono tabular-nums">
                  {Math.floor(currentTime)}s / 60s
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Chapters Playlist */}
        <div className="lg:col-span-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#131C31]">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                ជំពូកវីដេអូទាំង ៦
              </h3>
              <span className="font-mono text-xs font-semibold text-teal-700 dark:text-amber-300">
                {completedIds.length}/{LESSONS.length} ({progressPct}%)
              </span>
            </div>

            <div className="mt-3 space-y-2">
              {LESSONS.map((lesson) => {
                const isActive = lesson.id === activeLessonId;
                const isDone = completedIds.includes(lesson.id);
                return (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() => jumpToTimestamp(lesson)}
                    className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                      isActive
                        ? 'border-teal-700 bg-teal-50/80 dark:border-amber-400 dark:bg-amber-950/20'
                        : 'border-slate-100 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <PlayCircle
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        isActive
                          ? 'text-teal-700 dark:text-amber-400'
                          : 'text-slate-400 dark:text-slate-500'
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-semibold text-teal-700 dark:text-amber-300">
                          {lesson.numberKh}
                        </span>
                        <span className="font-mono text-slate-500 dark:text-slate-400">
                          {lesson.durationLabel}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs font-semibold text-slate-900 dark:text-white">
                        {lesson.title}
                      </p>
                    </div>
                    {isDone && (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Detailed Step-by-Step Cards */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            សេចក្តីណែនាំលម្អិតតាមជំហាន
          </h3>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            ចុចធីកលើមេរៀនដែលអ្នកបានរៀនចប់
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {LESSONS.map((lesson) => {
            const isDone = completedIds.includes(lesson.id);
            const isActive = lesson.id === activeLessonId;
            return (
              <div
                key={lesson.id}
                className={`flex flex-col justify-between rounded-2xl border bg-white p-5 dark:bg-[#131C31] ${
                  isActive
                    ? 'border-teal-700/60 dark:border-amber-400/60'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-teal-700 dark:text-amber-300">
                        {lesson.numberKh} · {lesson.durationLabel}
                      </p>
                      <h4 className="mt-0.5 font-display text-base font-bold text-slate-900 dark:text-white">
                        {lesson.title}
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleCompleted(lesson.id)}
                      className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      {isDone ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                          <span>ចេះហើយ</span>
                        </>
                      ) : (
                        <>
                          <Circle className="h-3.5 w-3.5 text-slate-400" />
                          <span>ធីករៀនចប់</span>
                        </>
                      )}
                    </button>
                  </div>

                  <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {lesson.summary}
                  </p>

                  <ol className="mt-3 space-y-2 text-xs text-slate-700 dark:text-slate-200">
                    {lesson.steps.map((step, sIdx) => (
                      <li key={sIdx} className="flex items-start gap-2.5 leading-relaxed">
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-slate-100 font-mono text-[11px] font-bold text-slate-800 dark:bg-slate-800 dark:text-amber-300">
                          {sIdx + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>

                  <p className="mt-3 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-600 dark:bg-[#0B1220] dark:text-slate-300">
                    <strong className="text-slate-900 dark:text-amber-300">គន្លឹះបន្ថែម៖</strong>{' '}
                    {lesson.tip}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => jumpToTimestamp(lesson)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Play className="h-3.5 w-3.5 text-teal-700 dark:text-amber-300" />
                    <span>មើលវីដេអូវគ្គនេះ</span>
                  </button>

                  <div className="flex flex-wrap gap-2">
                    {lesson.actions.map((act) => (
                      <button
                        key={act.target}
                        type="button"
                        onClick={() => onNavigateSection(act.target)}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-teal-700 px-3 text-xs font-semibold text-white hover:bg-teal-800 dark:bg-amber-400 dark:text-slate-950 dark:hover:bg-amber-300 cursor-pointer"
                      >
                        <span>{act.label}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Quick Mobile Install Reminder */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-[#131C31]">
        <div className="flex items-start gap-3">
          <Smartphone className="mt-0.5 h-5 w-5 shrink-0 text-teal-700 dark:text-amber-300" />
          <div className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            <p className="font-semibold text-slate-900 dark:text-white">
              ចង់ចែករំលែកកម្មវិធី និងវីដេអូណែនាំនេះទៅមិត្តភក្តិ ឬគ្រួសារ?
            </p>
            <p className="mt-0.5">
              អ្នកអាចចុច «ទាញយកវីដេអូ (.mp4)» ខាងលើដើម្បីផ្ញើតាម Telegram ឬ Messenger ហើយអ្នកប្រើម្នាក់ៗអាចបង្កើតគណនីផ្ទាល់ខ្លួនដោយឯករាជ្យ។
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigateSection('settings')}
          className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <span>បើកទំព័រដំឡើង និងចែករំលែក</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};
