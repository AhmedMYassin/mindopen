import React, { useState, useRef, useEffect } from 'react';
import { BoardItem } from './types';
import { Trash2 } from 'lucide-react';

interface BoardItemComponentProps {
  item: BoardItem;
  isSelected: boolean;
  onSelect: (id: string, e: React.MouseEvent) => void;
  onUpdateText: (id: string, text: string) => void;
  onDelete: (id: string) => void;
  onStartDrag: (id: string, e: React.MouseEvent) => void;
  onChangeColor: (id: string, color: string) => void;
}

const COLOR_PALETTE = [
  { name: 'Yellow', value: '#fef08a' },
  { name: 'Peach', value: '#fed7aa' },
  { name: 'Green', value: '#bbf7d0' },
  { name: 'Blue', value: '#bae6fd' },
  { name: 'Purple', value: '#e9d5ff' },
  { name: 'Pink', value: '#fbcfe8' },
  { name: 'White', value: '#ffffff' },
];

export const BoardItemComponent: React.FC<BoardItemComponentProps> = ({
  item,
  isSelected,
  onSelect,
  onUpdateText,
  onDelete,
  onStartDrag,
  onChangeColor,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(item.text);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setEditText(item.text);
  }, [item.text]);

  useEffect(() => {
    if (isEditing && textareaRef.current) {
      textareaRef.current.focus();
      textareaRef.current.select();
    }
  }, [isEditing]);

  const handleFinishEditing = () => {
    setIsEditing(false);
    onUpdateText(item.id, editText.trim() === '' ? 'Untitled' : editText);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setIsEditing(false);
      setEditText(item.text);
    }
  };

  // Base style depending on type
  const isSticky = item.type === 'sticky';
  const isCard = item.type === 'card';
  const isShapeCircle = item.type === 'shape' && item.shapeType === 'circle';

  return (
    <div
      style={{
        transform: `translate(${item.x}px, ${item.y}px)`,
        width: item.width,
        height: item.height,
        position: 'absolute',
        top: 0,
        left: 0,
      }}
      className="group select-none"
      onMouseDown={(e) => {
        e.stopPropagation();
        onSelect(item.id, e);
        if (!isEditing) {
          onStartDrag(item.id, e);
        }
      }}
      onClick={(e) => {
        e.stopPropagation();
      }}
      onDoubleClick={(e) => {
        e.stopPropagation();
        setIsEditing(true);
      }}
    >
      {/* Visual Container */}
      <div
        style={{
          backgroundColor: item.color,
          borderRadius: isShapeCircle ? '50%' : isSticky ? '4px' : '12px',
        }}
        className={`w-full h-full p-3.5 flex flex-col justify-between transition-shadow relative ${
          isSticky
            ? 'shadow-md hover:shadow-lg'
            : isCard
            ? 'shadow-sm border border-slate-200 hover:shadow-md'
            : 'border border-slate-300 shadow-sm'
        } ${isSelected ? 'ring-2 ring-indigo-500 ring-offset-2' : ''}`}
      >
        {/* Sticky Note Top fold / pin indicator subtle effect */}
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

        {/* Selected Floating Mini-Toolbar */}
        {isSelected && !isEditing && (
          <div
            className="absolute -top-11 left-0 flex items-center gap-1.5 bg-white/95 backdrop-blur-md px-2 py-1 rounded-xl shadow-lg border border-slate-200 z-30"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Color Pickers */}
            <div className="flex items-center gap-1">
              {COLOR_PALETTE.map((c) => (
                <button
                  key={c.name}
                  onClick={(e) => {
                    e.stopPropagation();
                    onChangeColor(item.id, c.value);
                  }}
                  style={{ backgroundColor: c.value }}
                  className={`w-4 h-4 rounded-full border transition-transform hover:scale-125 cursor-pointer ${
                    item.color === c.value ? 'border-slate-800 scale-110 shadow-sm' : 'border-slate-300'
                  }`}
                  title={c.name}
                />
              ))}
            </div>

            <div className="w-px h-3.5 bg-slate-200 mx-0.5" />

            {/* Delete button */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDelete(item.id);
              }}
              className="p-1 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition cursor-pointer"
              title="Delete Note"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
