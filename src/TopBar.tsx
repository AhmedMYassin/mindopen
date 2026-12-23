import React from 'react';
import { LayoutGrid, Network } from 'lucide-react';
import { ViewMode } from './types';
import { APP_NAME } from './constants';
import { TitleEditor } from './TitleEditor';

interface TopBarProps {
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  title: string;
  fallbackTitle: string;
  onSaveTitle: (title: string) => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  viewMode,
  onViewModeChange,
  title,
  fallbackTitle,
  onSaveTitle,
}) => {
  return (
    <header
      className="absolute top-4 left-4 xl:left-6 z-50 max-w-[calc(100vw-2rem)] flex items-center gap-3 overflow-x-auto bg-white/90 backdrop-blur-md px-4 py-2 rounded-2xl shadow-sm border border-slate-200"
      onMouseDown={(e) => e.stopPropagation()}
    >
      <div
        aria-hidden="true"
        className="w-6 h-6 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-bold text-xs"
      >
        M
      </div>
      <span className="font-semibold text-slate-800 text-sm tracking-tight">{APP_NAME}</span>

      <div className="w-px h-4 bg-slate-200 mx-1" />

      {/* View mode toggle */}
      <div
        role="group"
        aria-label="View mode"
        className="flex items-center bg-slate-100 p-0.5 rounded-xl border border-slate-200"
      >
        <button
          type="button"
          aria-pressed={viewMode === 'mindmap'}
          onClick={() => onViewModeChange('mindmap')}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 ${
            viewMode === 'mindmap'
              ? 'bg-white text-indigo-600 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Network className="w-3.5 h-3.5" />
          Mind Map
        </button>
        <button
          type="button"
          aria-pressed={viewMode === 'notes'}
          onClick={() => onViewModeChange('notes')}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 ${
            viewMode === 'notes'
              ? 'bg-white text-indigo-600 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <LayoutGrid className="w-3.5 h-3.5" />
          Mind Notes
        </button>
      </div>

      <div className="w-px h-4 bg-slate-200 mx-1" />

      <TitleEditor title={title} fallbackTitle={fallbackTitle} onSave={onSaveTitle} />
    </header>
  );
};
