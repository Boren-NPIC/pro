import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'មានបញ្ហាកម្មវិធីកើតឡើងដោយមិនបានរំពឹងទុក។',
    };
  }

  render() {
    if (this.state.hasError) {
      let friendly = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message) as {
          error?: string;
          operationType?: string;
          path?: string;
        };
        if (parsed?.error) {
          friendly = `${parsed.error} (${parsed.operationType || 'ប្រតិបត្តិការ'} លើ ${parsed.path || 'ទិន្នន័យ'})`;
        }
      } catch {
        // Use raw message
      }

      return (
        <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6 dark:bg-slate-950">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-3 text-red-700 dark:text-red-400">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <h2 className="text-base font-semibold">ការស្តារកម្មវិធីឡើងវិញ</h2>
            </div>
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 break-words">
              {friendly}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 dark:bg-teal-700 dark:hover:bg-teal-600 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>ផ្ទុកកម្មវិធីឡើងវិញ</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
