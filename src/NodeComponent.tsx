import React, { useState, useRef, useEffect } from 'react';
import { MindMapNode, BRANCH_COLORS } from './types';
import { Plus, Trash2 } from 'lucide-react';

interface NodeComponentProps {
  node: MindMapNode;
  isSelected: boolean;
  onSelect: (id: string) => void;
  onUpdateText: (id: string, text: string) => void;
  onAddChild: (parentId: string) => void;
  onDeleteNode: (id: string) => void;
}

export const NodeComponent: React.FC<NodeComponentProps> = ({
  node,
  isSelected,
  onSelect,
  onUpdateText,
  onAddChild,
  onDeleteNode,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [text, setText] = useState(node.text);
  const inputRef = useRef<HTMLInputElement>(null);

  const isRoot = node.id === 'root';
  const colorTheme = node.color ? BRANCH_COLORS[node.color] : undefined;

  useEffect(() => {
    setText(node.text);
  }, [node.text]);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleBlur = () => {
    setIsEditing(false);
    if (text.trim() && text !== node.text) {
      onUpdateText(node.id, text.trim());
    } else {
      setText(node.text);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      inputRef.current?.blur();
    } else if (e.key === 'Escape') {
      setText(node.text);
      setIsEditing(false);
    }
  };

  // Node position calculation (node.x, node.y is the center)
  const left = (node.x ?? 0) - (node.width ?? 140) / 2;
  const top = (node.y ?? 0) - (node.height ?? 44) / 2;

  return (
    <div
      style={{
        transform: `translate(${left}px, ${top}px)`,
        width: `${node.width ?? 140}px`,
        minHeight: `${node.height ?? 44}px`,
      }}
      className={`absolute group transition-all duration-150 cursor-pointer ${
        isSelected ? 'z-30' : 'z-10'
      }`}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(node.id);
      }}
      onDoubleClick={(e) => {
        e.stopPropagation();
        setIsEditing(true);
      }}
    >
      {/* Node Box */}
      <div
        className={`flex items-center justify-center px-4 py-2.5 rounded-full shadow-sm border transition-all ${
          isRoot
            ? 'bg-slate-900 border-slate-900 text-white font-bold text-base shadow-md'
            : 'bg-white font-medium text-sm text-slate-800 hover:border-slate-400'
        }`}
        style={{
          borderColor: isSelected
            ? (colorTheme ? colorTheme.lineColor : '#4f46e5')
            : (!isRoot && colorTheme ? colorTheme.lineColor : undefined),
          borderWidth: isSelected ? '2px' : '1px',
          boxShadow: isSelected
            ? '0 10px 20px -3px rgba(0, 0, 0, 0.12), 0 4px 6px -2px rgba(0, 0, 0, 0.05)'
            : undefined,
        }}
      >
        {/* Optional left accent tag/dot for non-root branch nodes */}
        {!isRoot && colorTheme && (
          <span
            className="w-2.5 h-2.5 rounded-full mr-2 shrink-0"
            style={{ backgroundColor: colorTheme.lineColor }}
          />
        )}

        {isEditing ? (
          <input
            ref={inputRef}
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            className={`w-full bg-transparent border-none outline-none text-center ${
              isRoot ? 'text-white' : 'text-slate-900'
            }`}
          />
        ) : (
          <span className="truncate max-w-full text-center">{node.text}</span>
        )}
      </div>

      {/* Floating Hover Action Handles */}
      <div className="absolute -right-3 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 z-40">
        <button
          onClick={(e) => {
            e.stopPropagation();
            onAddChild(node.id);
          }}
          title="Add child node"
          className="w-6 h-6 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white flex items-center justify-center shadow-md text-xs"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
        {!isRoot && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDeleteNode(node.id);
            }}
            title="Delete node"
            className="w-6 h-6 rounded-full bg-rose-500 hover:bg-rose-600 text-white flex items-center justify-center shadow-md text-xs"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};
