import React from 'react';
import { clearWorkspaceStorage } from './storage';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

/** Last-resort guard: keeps a crash from showing a blank page and offers recovery. */
export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : 'Unexpected error',
    };
  }

  componentDidCatch(error: unknown, info: React.ErrorInfo): void {
    console.error('MindOpen crashed', error, info);
  }

  handleResetLocalData = (): void => {
    if (!window.confirm('Reset all locally saved MindOpen data and reload?')) return;
    clearWorkspaceStorage();
    window.location.reload();
  };

  render(): React.ReactNode {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6 text-slate-800">
        <div
          role="alert"
          className="max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <h1 className="text-base font-semibold">Something went wrong</h1>
          <p className="mt-2 text-sm text-slate-600">
            MindOpen hit an unexpected error. Reloading usually fixes it. If it keeps happening, you
            can reset the locally saved data.
          </p>
          <p className="mt-2 break-words font-mono text-xs text-rose-600">{this.state.message}</p>
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
            >
              Reload
            </button>
            <button
              type="button"
              onClick={this.handleResetLocalData}
              className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
            >
              Reset local data
            </button>
          </div>
        </div>
      </div>
    );
  }
}
