import React from 'react';
import { ViewMode } from './types';

interface ShortcutsPanelProps {
  viewMode: ViewMode;
}

const kbdClass = 'px-1.5 py-0.5 bg-slate-100 border border-slate-300 rounded font-mono';

export const ShortcutsPanel: React.FC<ShortcutsPanelProps> = ({ viewMode }) => {
  return (
    <div
      role="region"
      aria-label="Shortcuts and tips"
      className="absolute top-36 xl:top-18 right-4 xl:right-6 z-50 bg-white/95 backdrop-blur-md p-4 rounded-2xl shadow-xl border border-slate-200 w-72 text-xs"
      onMouseDown={(e) => e.stopPropagation()}
    >
      <div className="font-semibold text-slate-800 mb-2">Shortcuts &amp; Tips</div>
      {viewMode === 'mindmap' ? (
        <ul className="space-y-1.5 text-slate-600">
          <li className="flex justify-between">
            <span>Add Child:</span>
            <kbd className={kbdClass}>Tab</kbd>
          </li>
          <li className="flex justify-between">
            <span>Add Sibling:</span>
            <kbd className={kbdClass}>Enter</kbd>
          </li>
          <li className="flex justify-between">
            <span>Delete Node:</span>
            <kbd className={kbdClass}>Delete</kbd>
          </li>
          <li className="flex justify-between">
            <span>Edit Text:</span>
            <span className="font-medium text-slate-700">Double Click</span>
          </li>
          <li className="flex justify-between">
            <span>Pan Canvas:</span>
            <span className="font-medium text-slate-700">Drag Background</span>
          </li>
          <li className="flex justify-between">
            <span>Zoom Canvas:</span>
            <span className="font-medium text-slate-700">Scroll Wheel</span>
          </li>
          <li className="flex justify-between">
            <span>Undo / Redo:</span>
            <kbd className={kbdClass}>Ctrl/Cmd + Z</kbd>
          </li>
        </ul>
      ) : (
        <ul className="space-y-1.5 text-slate-600">
          <li className="flex justify-between">
            <span>Add Sticky / Card:</span>
            <span className="font-medium text-slate-700">Left Toolbar</span>
          </li>
          <li className="flex justify-between">
            <span>Move Sticky / Card:</span>
            <span className="font-medium text-slate-700">Drag &amp; Drop</span>
          </li>
          <li className="flex justify-between">
            <span>Resize Note:</span>
            <span className="font-medium text-slate-700">Corner Handle</span>
          </li>
          <li className="flex justify-between">
            <span>Connect Notes:</span>
            <span className="font-medium text-slate-700">Connect Tool</span>
          </li>
          <li className="flex justify-between">
            <span>Change Color:</span>
            <span className="font-medium text-slate-700">Select &amp; Pick</span>
          </li>
          <li className="flex justify-between">
            <span>Delete Item:</span>
            <kbd className={kbdClass}>Delete</kbd>
          </li>
          <li className="flex justify-between">
            <span>Edit Text:</span>
            <span className="font-medium text-slate-700">Double Click</span>
          </li>
          <li className="flex justify-between">
            <span>Pan Canvas:</span>
            <span className="font-medium text-slate-700">Drag Background</span>
          </li>
          <li className="flex justify-between">
            <span>Undo / Redo:</span>
            <kbd className={kbdClass}>Ctrl/Cmd + Z</kbd>
          </li>
        </ul>
      )}
    </div>
  );
};
