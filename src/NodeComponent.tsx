import React, { useEffect, useRef, useState } from 'react';
import { BRANCH_COLORS, MindMapNode } from './types';
import { NODE_HEIGHT, NODE_WIDTH, ROOT_ID } from './constants';
import { Plus, Trash2 } from 'lucide-react';

interface NodeComponentProps {
  node: MindMapNode;
  isSelected: boolean;
  autoEdit: boolean;
  onAutoEditConsumed: (id: string) => void;
  onSelect: (id: string) => void;
  onUpdateText: (id: string, text: string) => void;
  onAddChild: (parentId: string) => void;
  onDeleteNode: (id: string) => void;
}

export const NodeComponent: React.FC<NodeComponentProps> = ({
  node,
  isSelected,
  autoEdit,
  onAutoEditConsumed,
  onSelect,
  onUpdateText,
  onAddChild,
  onDeleteNode,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [text, setText] = useState(node.text);
  const inputRef = useRef<HTMLInputElement>(null);
  const cancelledRef = useRef(false);

  const isRoot = node.id === ROOT_ID;
  const colorTheme = node.color ? BRANCH_COLORS[node.color] : undefined;

  useEffect(() => {
    setText(node.text);
  }, [node.text]);

  // Enter edit mode for freshly created nodes.
  useEffect(() => {
    if (autoEdit && !isEditing) {
      setIsEditing(true);
      onAutoEditConsumed(node.id);
    }
  }, [autoEdit, isEditing, node.id, onAutoEditConsumed]);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleBlur = () => {
    setIsEditing(false);
    if (cancelledRef.current) {
      cancelledRef.current = false;
      setText(node.text);
      return;
    }
    const trimmed = text.trim();
    if (trimmed && trimmed !== node.text) {
      onUpdateText(node.id, trimmed);
    } else {
      setText(node.text);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      inputRef.current?.blur();
    } else if (e.key === 'Escape') {
      e.stopPropagation();
      cancelledRef.current = true;
      setText(node.text);
      inputRef.current?.blur();
    }
  };

  // node.x / node.y is the centre of the node
  const left = (node.x ?? 0) - (node.width ?? NODE_WIDTH) / 2;
  const top = (node.y ?? 0) - (node.height ?? NODE_HEIGHT) / 2;
  const borderColor = isSelected
    ? (colorTheme?.lineColor ?? '#4f46e5')
    : !isRoot
      ? colorTheme?.lineColor
      : undefined;

  const dot = !isRoot && colorTheme && (
    <span
      aria-hidden="true"
      className="w-2.5 h-2.5 rounded-full mr-2 shrink-0"
      style={{ backgroundColor: colorTheme.lineColor }}
    />
  );

  const boxStyle: React.CSSProperties = {
    borderColor,
    borderWidth: isSelected ? '2px' : '1px',
    boxShadow: isSelected
      ? '0 10px 20px -3px rgba(0, 0, 0, 0.12), 0 4px 6px -2px rgba(0, 0, 0, 0.05)'
      : undefined,
  };

  return (
    <div
      data-canvas-item
      style={{
        transform: `translate(${left}px, ${top}px)`,
        width: `${node.width ?? NODE_WIDTH}px`,
        height: `${node.height ?? NODE_HEIGHT}px`,
      }}
      className={`absolute group transition-all duration-150 ${isSelected ? 'z-30' : 'z-10'}`}
    >
      {isEditing ? (
        <div
          className={`flex h-full items-center justify-center px-4 rounded-full shadow-sm border ${
            isRoot ? 'bg-slate-900 border-slate-900' : 'bg-white'
          }`}
          style={boxStyle}
        >
          {dot}
          <input
            ref={inputRef}
            type="text"
            value={text}
            aria-label="Node text"
            onChange={(e) => setText(e.target.value)}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            className={`w-full min-w-0 bg-transparent border-none outline-none text-center ${
              isRoot ? 'text-white font-bold text-base' : 'text-slate-900 font-medium text-sm'
            }`}
          />
        </div>
      ) : (
        <button
          type="button"
          data-node-main
          onClick={(e) => {
            e.stopPropagation();
            onSelect(node.id);
          }}
          onDoubleClick={(e) => {
            e.stopPropagation();
            setIsEditing(true);
          }}
          aria-label={`Mind map node: ${node.text}`}
          title={node.text}
          className={`flex h-full w-full items-center justify-center px-4 rounded-full shadow-sm border transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 ${
            isRoot
              ? 'bg-slate-900 border-slate-900 text-white font-bold text-base shadow-md'
              : 'bg-white font-medium text-sm text-slate-800 hover:border-slate-400'
          }`}
          style={boxStyle}
        >
          {dot}
          <span className="line-clamp-3 break-words text-center leading-5">{node.text}</span>
        </button>
      )}

      {/* Floating hover / focus action handles */}
      <div className="absolute -right-3 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity flex items-center gap-1 z-40">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onAddChild(node.id);
          }}
          title="Add child node"
          aria-label={`Add child to ${node.text}`}
          className="w-6 h-6 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white flex items-center justify-center shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
        {!isRoot && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDeleteNode(node.id);
            }}
            title="Delete node"
            aria-label={`Delete ${node.text}`}
            className="w-6 h-6 rounded-full bg-rose-500 hover:bg-rose-600 text-white flex items-center justify-center shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};
