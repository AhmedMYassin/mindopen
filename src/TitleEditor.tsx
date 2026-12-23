import React, { useEffect, useRef, useState } from 'react';
import { Check, Pencil } from 'lucide-react';

interface TitleEditorProps {
  title: string;
  fallbackTitle: string;
  onSave: (title: string) => void;
}

/** Inline-editable title for the active view (mind map title or notes board title). */
export const TitleEditor: React.FC<TitleEditorProps> = ({ title, fallbackTitle, onSave }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [value, setValue] = useState(title);
  const inputRef = useRef<HTMLInputElement>(null);

  // Keep the input in sync when the title changes externally (import, undo, view switch).
  useEffect(() => {
    if (!isEditing) setValue(title);
  }, [title, isEditing]);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const startEditing = () => {
    setValue(title);
    setIsEditing(true);
  };

  const commit = () => {
    const next = value.trim() || fallbackTitle;
    setIsEditing(false);
    setValue(next);
    onSave(next);
  };

  const cancel = () => {
    setIsEditing(false);
    setValue(title);
  };

  if (isEditing) {
    return (
      <div className="flex items-center gap-1">
        <input
          ref={inputRef}
          type="text"
          value={value}
          aria-label="Title"
          onChange={(e) => setValue(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              commit();
            } else if (e.key === 'Escape') {
              e.stopPropagation();
              cancel();
            }
          }}
          className="text-xs font-medium text-slate-800 bg-slate-100 px-2 py-1 rounded-lg border border-indigo-400 outline-none w-44"
          placeholder="Enter title..."
        />
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            commit();
          }}
          className="p-1 text-emerald-600 hover:bg-emerald-50 rounded-md transition cursor-pointer focus-visible:outline-2 focus-visible:outline-emerald-500"
          title="Save Title"
          aria-label="Save title"
        >
          <Check className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={startEditing}
      className="flex items-center gap-1.5 px-2 py-1 rounded-lg hover:bg-slate-100 transition cursor-pointer group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
      title="Click to rename"
    >
      <span className="text-xs font-medium text-slate-700 max-w-[180px] truncate">{title}</span>
      <Pencil className="w-3 h-3 text-slate-400 opacity-60 group-hover:opacity-100 group-hover:text-slate-600 transition" />
    </button>
  );
};
