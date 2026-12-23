import React, { useEffect, useRef, useState } from 'react';
import { NoteItem } from './types';
import { NOTE_COLOR_PALETTE } from './constants';
import { Trash2 } from 'lucide-react';

interface NoteItemComponentProps {
  item: NoteItem;
  isSelected: boolean;
  isConnectSource: boolean;
  isConnecting: boolean;
  autoEdit: boolean;
  onAutoEditConsumed: (id: string) => void;
  onSelect: (id: string) => void;
  onUpdateText: (id: string, text: string) => void;
  onDelete: (id: string) => void;
  onStartDrag: (id: string, e: React.MouseEvent) => void;
  onStartResize: (id: string, e: React.MouseEvent) => void;
  onChangeColor: (id: string, color: string) => void;
}

export const NoteItemComponent: React.FC<NoteItemComponentProps> = ({
  item,
  isSelected,
  isConnectSource,
  isConnecting,
  autoEdit,
  onAutoEditConsumed,
  onSelect,
  onUpdateText,
  onDelete,
  onStartDrag,
  onStartResize,
  onChangeColor,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(item.text);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const cancelledRef = useRef(false);

  useEffect(() => {
    setEditText(item.text);
  }, [item.text]);

  // Enter edit mode for freshly created notes.
  useEffect(() => {
    if (autoEdit && !isEditing) {
      setIsEditing(true);
      onAutoEditConsumed(item.id);
    }
  }, [autoEdit, isEditing, item.id, onAutoEditConsumed]);

  useEffect(() => {
    if (isEditing && textareaRef.current) {
      textareaRef.current.focus();
      textareaRef.current.select();
    }
  }, [isEditing]);

  const handleFinishEditing = () => {
    setIsEditing(false);
    if (cancelledRef.current) {
      cancelledRef.current = false;
      setEditText(item.text);
      return;
    }
    onUpdateText(item.id, editText.trim() === '' ? 'Untitled' : editText);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      cancelledRef.current = true;
      setEditText(item.text);
      textareaRef.current?.blur();
    }
  };

  const isSticky = item.type === 'sticky';

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`Note: ${item.text}`}
      style={{
        transform: `translate(${item.x}px, ${item.y}px)`,
        width: item.width,
        height: item.height,
        position: 'absolute',
        top: 0,
        left: 0,
      }}
      className="group select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
      onMouseDown={(e) => {
        e.stopPropagation();
        onSelect(item.id);
        if (!isEditing && !isConnecting) {
          onStartDrag(item.id, e);
        }
      }}
      onClick={(e) => {
        e.stopPropagation();
      }}
      onDoubleClick={(e) => {
        e.stopPropagation();
        if (!isConnecting) setIsEditing(true);
      }}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return;
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(item.id);
        }
      }}
    >
      {/* Visual Container */}
      <div
        style={{
          backgroundColor: item.color,
          borderRadius: isSticky ? '4px' : '12px',
        }}
        className={`relative w-full h-full p-3.5 flex flex-col justify-between transition-shadow ${
          isSticky
            ? 'shadow-md hover:shadow-lg'
            : 'shadow-sm border border-slate-200 hover:shadow-md'
        } ${
          isConnectSource
            ? 'ring-2 ring-emerald-500 ring-offset-2'
            : isSelected
              ? 'ring-2 ring-indigo-500 ring-offset-2'
              : ''
        }`}
      >
        {/* Sticky note top fold / pin indicator */}
        {isSticky && (
          <div className="absolute top-0 right-0 w-6 h-6 overflow-hidden pointer-events-none">
            <div className="w-12 h-12 bg-black/5 -rotate-45 transform origin-top-left -translate-y-6"></div>
          </div>
        )}

        {/* Content Body */}
        <div className="w-full h-full flex flex-col overflow-hidden">
          {isEditing ? (
            <textarea
              ref={textareaRef}
              value={editText}
              aria-label="Note text"
              onChange={(e) => setEditText(e.target.value)}
              onBlur={handleFinishEditing}
              onKeyDown={handleKeyDown}
              className="w-full h-full bg-transparent resize-none border-none outline-none font-medium text-slate-800 text-sm leading-relaxed"
              placeholder="Type note..."
            />
          ) : (
            <div className="w-full h-full overflow-hidden text-ellipsis whitespace-pre-wrap font-medium text-slate-800 text-sm leading-relaxed">
              {item.text}
            </div>
          )}
        </div>

        {/* Resize handle */}
        {isSelected && !isEditing && !isConnecting && (
          <button
            type="button"
            aria-label={`Resize ${item.text.split('\n')[0]}`}
            title="Drag to resize"
            onMouseDown={(e) => {
              e.stopPropagation();
              onStartResize(item.id, e);
            }}
            className="absolute -bottom-1.5 -right-1.5 w-4 h-4 rounded-full bg-white border-2 border-indigo-500 cursor-nwse-resize shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
          />
        )}

        {/* Selected floating mini-toolbar */}
        {isSelected && !isEditing && !isConnecting && (
          <div
            className="absolute -top-11 left-0 flex items-center gap-1.5 bg-white/95 backdrop-blur-md px-2 py-1 rounded-xl shadow-lg border border-slate-200 z-30"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Color pickers */}
            <div className="flex items-center gap-1">
              {NOTE_COLOR_PALETTE.map((color) => (
                <button
                  key={color.name}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onChangeColor(item.id, color.value);
                  }}
                  style={{ backgroundColor: color.value }}
                  aria-label={`Color ${color.name}`}
                  className={`w-4 h-4 rounded-full border transition-transform hover:scale-125 cursor-pointer ${
                    item.color === color.value
                      ? 'border-slate-800 scale-110 shadow-sm'
                      : 'border-slate-300'
                  }`}
                  title={color.name}
                />
              ))}
            </div>

            <div className="w-px h-3.5 bg-slate-200 mx-0.5" />

            {/* Delete button */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(item.id);
              }}
              className="p-1 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition cursor-pointer"
              title="Delete Note"
              aria-label="Delete note"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
