import React, { useRef } from 'react';
import {
  Download,
  HelpCircle,
  Maximize2,
  Scan,
  Plus,
  Redo2,
  RotateCcw,
  Trash2,
  Undo2,
  Upload,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { ViewMode } from './types';
import { ROOT_ID } from './constants';

interface ViewToolbarProps {
  viewMode: ViewMode;
  selectedNodeId: string;
  zoom: number;
  canUndo: boolean;
  canRedo: boolean;
  shortcutsOpen: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onAddChild: () => void;
  onDeleteNode: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
  onFit: () => void;
  onClear: () => void;
  onImportFile: (file: File) => void;
  onExport: () => void;
  onToggleShortcuts: () => void;
}

const iconButtonClass =
  'p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg transition cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:bg-transparent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500';

export const ViewToolbar: React.FC<ViewToolbarProps> = ({
  viewMode,
  selectedNodeId,
  zoom,
  canUndo,
  canRedo,
  shortcutsOpen,
  onUndo,
  onRedo,
  onAddChild,
  onDeleteNode,
  onZoomIn,
  onZoomOut,
  onResetZoom,
  onFit,
  onClear,
  onImportFile,
  onExport,
  onToggleShortcuts,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <div
      className="absolute top-20 xl:top-4 right-4 xl:right-6 z-50 max-w-[calc(100vw-2rem)] flex items-center gap-1.5 overflow-x-auto bg-white/90 backdrop-blur-md px-3 py-1.5 rounded-2xl shadow-sm border border-slate-200"
      onMouseDown={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        onClick={onUndo}
        disabled={!canUndo}
        className={iconButtonClass}
        title="Undo (Ctrl/Cmd+Z)"
        aria-label="Undo"
      >
        <Undo2 className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={onRedo}
        disabled={!canRedo}
        className={iconButtonClass}
        title="Redo (Ctrl/Cmd+Shift+Z)"
        aria-label="Redo"
      >
        <Redo2 className="w-4 h-4" />
      </button>

      <div className="w-px h-5 bg-slate-200 mx-1" />

      {viewMode === 'mindmap' && (
        <>
          <button
            type="button"
            onClick={onAddChild}
            className="flex items-center gap-1 text-xs font-medium px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Child
          </button>

          {selectedNodeId !== ROOT_ID && (
            <button
              type="button"
              onClick={onDeleteNode}
              className="flex items-center gap-1 text-xs font-medium px-2.5 py-1.5 rounded-xl hover:bg-rose-50 text-rose-600 transition cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500"
              title="Delete Selected Node"
              aria-label="Delete selected node"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}

          <div className="w-px h-5 bg-slate-200 mx-1" />
        </>
      )}

      <button
        type="button"
        onClick={onZoomIn}
        className={iconButtonClass}
        title="Zoom In"
        aria-label="Zoom in"
      >
        <ZoomIn className="w-4 h-4" />
      </button>
      <span className="text-xs font-mono font-medium text-slate-500 w-9 text-center">
        {Math.round(zoom * 100)}%
      </span>
      <button
        type="button"
        onClick={onZoomOut}
        className={iconButtonClass}
        title="Zoom Out"
        aria-label="Zoom out"
      >
        <ZoomOut className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={onResetZoom}
        className={iconButtonClass}
        title="Reset Zoom to 100%"
        aria-label="Reset zoom"
      >
        <Maximize2 className="w-4 h-4" />
      </button>

      <div className="w-px h-5 bg-slate-200 mx-1" />

      <button
        type="button"
        onClick={onFit}
        className={iconButtonClass}
        title="Fit to Content"
        aria-label="Fit to content"
      >
        <Scan className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={onClear}
        className={`${iconButtonClass} hover:bg-rose-50 hover:text-rose-600`}
        title={viewMode === 'mindmap' ? 'Reset Mind Map' : 'Clear Notes Board'}
        aria-label={viewMode === 'mindmap' ? 'Reset mind map' : 'Clear notes board'}
      >
        <RotateCcw className="w-4 h-4" />
      </button>

      <input
        type="file"
        ref={fileInputRef}
        accept=".json,application/json"
        className="hidden"
        aria-hidden="true"
        tabIndex={-1}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onImportFile(file);
          e.target.value = '';
        }}
      />
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        className={iconButtonClass}
        title="Import JSON"
        aria-label="Import JSON"
      >
        <Upload className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={onExport}
        className={iconButtonClass}
        title="Export JSON"
        aria-label="Export JSON"
      >
        <Download className="w-4 h-4" />
      </button>

      <button
        type="button"
        onClick={onToggleShortcuts}
        aria-expanded={shortcutsOpen}
        className={`p-1.5 rounded-lg transition cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 ${
          shortcutsOpen ? 'bg-indigo-50 text-indigo-600' : 'text-slate-600 hover:bg-slate-100'
        }`}
        title="Keyboard Shortcuts"
        aria-label="Keyboard shortcuts"
      >
        <HelpCircle className="w-4 h-4" />
      </button>
    </div>
  );
};
