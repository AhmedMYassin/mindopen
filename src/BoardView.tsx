import React, { useState, useRef, useCallback, useEffect } from 'react';
import { BoardData, BoardItem, BoardItemType } from './types';
import { BoardItemComponent } from './BoardItemComponent';
import { BoardConnectors } from './BoardConnectors';
import { StickyNote, Square, Link2, Trash2 } from 'lucide-react';

interface BoardViewProps {
  boardData: BoardData;
  onChangeBoardData: (data: BoardData) => void;
  zoom: number;
  pan: { x: number; y: number };
}

export const BoardView: React.FC<BoardViewProps> = ({
  boardData,
  onChangeBoardData,
  zoom,
  pan,
}) => {
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [selectedConnectorId, setSelectedConnectorId] = useState<string | null>(null);
  const [draggedItemId, setDraggedItemId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isConnecting, setIsConnecting] = useState<boolean>(false);
  const [connectSourceId, setConnectSourceId] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);

  // Update single item
  const handleUpdateItem = useCallback(
    (id: string, updates: Partial<BoardItem>) => {
      onChangeBoardData({
        ...boardData,
        items: boardData.items.map((item) => (item.id === id ? { ...item, ...updates } : item)),
      });
    },
    [boardData, onChangeBoardData]
  );

  // Add Item (sticky or card)
  const handleAddItem = (type: BoardItemType) => {
    // Position near the center of the current viewport
    const centerX = (-pan.x + window.innerWidth / 2) / zoom;
    const centerY = (-pan.y + window.innerHeight / 2) / zoom;

    const defaultColors: Record<BoardItemType, string> = {
      sticky: '#fef08a',
      card: '#ffffff',
      shape: '#e0e7ff',
    };

    const newItem: BoardItem = {
      id: `${type}-${Date.now()}`,
      type,
      x: centerX - 80 + (Math.random() * 40 - 20),
      y: centerY - 80 + (Math.random() * 40 - 20),
      width: type === 'sticky' ? 170 : 240,
      height: type === 'sticky' ? 170 : 130,
      text: type === 'sticky' ? 'New Sticky Note' : 'New Board Card',
      color: defaultColors[type],
    };

    onChangeBoardData({
      ...boardData,
      items: [...boardData.items, newItem],
    });
    setSelectedItemId(newItem.id);
    setSelectedConnectorId(null);
  };

  // Delete Item
  const handleDeleteItem = useCallback(
    (id: string) => {
      onChangeBoardData({
        items: boardData.items.filter((item) => item.id !== id),
        connectors: boardData.connectors.filter((c) => c.fromId !== id && c.toId !== id),
      });
      if (selectedItemId === id) setSelectedItemId(null);
    },
    [boardData, onChangeBoardData, selectedItemId]
  );

  // Delete Connector
  const handleDeleteConnector = useCallback(
    (id: string) => {
      onChangeBoardData({
        ...boardData,
        connectors: boardData.connectors.filter((c) => c.id !== id),
      });
      if (selectedConnectorId === id) setSelectedConnectorId(null);
    },
    [boardData, onChangeBoardData, selectedConnectorId]
  );

  // Keyboard shortcut to delete selected item or connector
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)) return;
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedConnectorId) {
          e.preventDefault();
          handleDeleteConnector(selectedConnectorId);
        } else if (selectedItemId) {
          e.preventDefault();
          handleDeleteItem(selectedItemId);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedItemId, selectedConnectorId, handleDeleteItem, handleDeleteConnector]);

  // Start dragging note
  const handleStartDrag = (id: string, e: React.MouseEvent) => {
    const item = boardData.items.find((i) => i.id === id);
    if (!item) return;

    // In canvas coordinates
    const canvasMouseX = (e.clientX - pan.x) / zoom;
    const canvasMouseY = (e.clientY - pan.y) / zoom;

    setDraggedItemId(id);
    setDragOffset({
      x: canvasMouseX - item.x,
      y: canvasMouseY - item.y,
    });
  };

  // Global mouse move while dragging item
  useEffect(() => {
    const handleGlobalMouseMove = (e: MouseEvent) => {
      if (!draggedItemId) return;

      const canvasMouseX = (e.clientX - pan.x) / zoom;
      const canvasMouseY = (e.clientY - pan.y) / zoom;

      const newX = Math.round(canvasMouseX - dragOffset.x);
      const newY = Math.round(canvasMouseY - dragOffset.y);

      onChangeBoardData({
        ...boardData,
        items: boardData.items.map((item) =>
          item.id === draggedItemId ? { ...item, x: newX, y: newY } : item
        ),
      });
    };

    const handleGlobalMouseUp = () => {
      if (draggedItemId) {
        setDraggedItemId(null);
      }
    };

    if (draggedItemId) {
      window.addEventListener('mousemove', handleGlobalMouseMove);
      window.addEventListener('mouseup', handleGlobalMouseUp);
    }

    return () => {
      window.removeEventListener('mousemove', handleGlobalMouseMove);
      window.removeEventListener('mouseup', handleGlobalMouseUp);
    };
  }, [draggedItemId, dragOffset, pan, zoom, boardData, onChangeBoardData]);

  // Connector linking logic
  const handleSelectForConnect = (id: string) => {
    if (!isConnecting) {
      setSelectedItemId(id);
      setSelectedConnectorId(null);
      return;
    }

    if (!connectSourceId) {
      setConnectSourceId(id);
    } else {
      if (connectSourceId !== id) {
        // Create connector
        const newConn = {
          id: `conn-${Date.now()}`,
          fromId: connectSourceId,
          toId: id,
          color: '#94a3b8',
        };
        onChangeBoardData({
          ...boardData,
          connectors: [...boardData.connectors, newConn],
        });
      }
      setIsConnecting(false);
      setConnectSourceId(null);
    }
  };

  return (
    <>
      {/* Board Floating Creation Toolbar on the Left */}
      <div
        className="absolute left-6 top-20 z-40 flex flex-col gap-2 bg-white/95 backdrop-blur-md p-2 rounded-2xl shadow-md border border-slate-200"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <button
          onClick={() => handleAddItem('sticky')}
          className="flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 transition cursor-pointer"
          title="Add Sticky Note"
        >
          <StickyNote className="w-4 h-4 text-amber-600" />
          <span>Sticky</span>
        </button>

        <button
          onClick={() => handleAddItem('card')}
          className="flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 transition cursor-pointer"
          title="Add Card"
        >
          <Square className="w-4 h-4 text-slate-500" />
          <span>Card</span>
        </button>

        <div className="w-full h-px bg-slate-200 my-0.5" />

        <button
          onClick={() => {
            setIsConnecting(!isConnecting);
            setConnectSourceId(null);
          }}
          className={`flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-xl transition cursor-pointer ${
            isConnecting
              ? 'bg-indigo-600 text-white'
              : 'hover:bg-slate-100 text-slate-600'
          }`}
          title="Connect two items"
        >
          <Link2 className="w-4 h-4" />
          <span>{isConnecting ? (connectSourceId ? 'Click target' : 'Pick source') : 'Connect'}</span>
        </button>
      </div>

      {/* Board Items & SVG Connectors Layer */}
      <div
        ref={containerRef}
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          transformOrigin: '0 0',
        }}
        className="absolute top-0 left-0 w-0 h-0 pointer-events-auto"
        onClick={(e) => {
          // Deselect only if clicking the background empty canvas directly
          if (e.target === containerRef.current) {
            setSelectedItemId(null);
            setSelectedConnectorId(null);
            if (isConnecting) {
              setIsConnecting(false);
              setConnectSourceId(null);
            }
          }
        }}
      >
        {/* SVG Connectors */}
        <svg className="overflow-visible pointer-events-none" style={{ position: 'absolute', top: 0, left: 0 }}>
          <BoardConnectors
            items={boardData.items}
            connectors={boardData.connectors}
            selectedConnectorId={selectedConnectorId}
            onSelectConnector={(id) => {
              setSelectedConnectorId(id);
              setSelectedItemId(null);
            }}
            onDeleteConnector={handleDeleteConnector}
          />
        </svg>

        {/* Board Items */}
        {boardData.items.map((item) => (
          <BoardItemComponent
            key={item.id}
            item={item}
            isSelected={selectedItemId === item.id || connectSourceId === item.id}
            onSelect={(id, e) => {
              if (isConnecting) {
                e.stopPropagation();
                handleSelectForConnect(id);
              } else {
                setSelectedItemId(id);
                setSelectedConnectorId(null);
              }
            }}
            onUpdateText={(id, text) => handleUpdateItem(id, { text })}
            onDelete={handleDeleteItem}
            onStartDrag={handleStartDrag}
            onChangeColor={(id, color) => handleUpdateItem(id, { color })}
          />
        ))}
      </div>
    </>
  );
};
