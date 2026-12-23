import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { NoteItem, NoteItemType, NotesData, Viewport } from './types';
import {
  CONNECTOR_COLOR_PALETTE,
  DEFAULT_CONNECTOR_COLOR,
  DEFAULT_NOTE_COLORS,
  NOTE_CARD_HEIGHT,
  NOTE_CARD_WIDTH,
  NOTE_MIN_HEIGHT,
  NOTE_MIN_WIDTH,
  NOTE_STICKY_SIZE,
} from './constants';
import { NoteItemComponent } from './NoteItemComponent';
import { NotesConnectors } from './NotesConnectors';
import { getConnectorMidpoint } from './notesGeometry';
import { createId } from './utils/id';
import { StickyNote, Square, Link2 } from 'lucide-react';

export type UpdateNotes = (updater: (prev: NotesData) => NotesData, coalesceKey?: string) => void;

interface NotesViewProps {
  notes: NotesData;
  updateNotes: UpdateNotes;
  viewport: Viewport;
  /** Incremented by the app when the user clicks the empty canvas or presses Escape. */
  deselectSignal: number;
}

const NEW_NOTE_TEXT: Record<NoteItemType, string> = {
  sticky: 'New Sticky Note',
  card: 'New Board Card',
};

export const NotesView: React.FC<NotesViewProps> = ({
  notes,
  updateNotes,
  viewport,
  deselectSignal,
}) => {
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [selectedConnectorId, setSelectedConnectorId] = useState<string | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [connectSourceId, setConnectSourceId] = useState<string | null>(null);
  const [autoEditId, setAutoEditId] = useState<string | null>(null);
  const [draggedItemId, setDraggedItemId] = useState<string | null>(null);
  const [resizingId, setResizingId] = useState<string | null>(null);

  const layerRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ id: string; offsetX: number; offsetY: number } | null>(null);
  const resizeRef = useRef<{
    id: string;
    startClientX: number;
    startClientY: number;
    width: number;
    height: number;
  } | null>(null);

  // Latest viewport for window-level mouse handlers.
  const viewRef = useRef(viewport);
  useEffect(() => {
    viewRef.current = viewport;
  }, [viewport]);

  // Clear selection / connect mode on background click or Escape.
  useEffect(() => {
    if (deselectSignal === 0) return;
    setSelectedItemId(null);
    setSelectedConnectorId(null);
    setIsConnecting(false);
    setConnectSourceId(null);
  }, [deselectSignal]);

  const clearAutoEdit = useCallback(() => setAutoEditId(null), []);

  // -------------------------------------------------------------------------
  // Item mutations
  // -------------------------------------------------------------------------

  const handleUpdateText = useCallback(
    (id: string, text: string) => {
      updateNotes((prev) => {
        const item = prev.items.find((candidate) => candidate.id === id);
        if (!item || item.text === text) return prev;
        return {
          ...prev,
          items: prev.items.map((candidate) =>
            candidate.id === id ? { ...candidate, text } : candidate
          ),
        };
      }, `text:${id}`);
    },
    [updateNotes]
  );

  const handleChangeColor = useCallback(
    (id: string, color: string) => {
      updateNotes((prev) => {
        const item = prev.items.find((candidate) => candidate.id === id);
        if (!item || item.color === color) return prev;
        return {
          ...prev,
          items: prev.items.map((candidate) =>
            candidate.id === id ? { ...candidate, color } : candidate
          ),
        };
      });
    },
    [updateNotes]
  );

  const handleDeleteItem = useCallback(
    (id: string) => {
      // Keep the rest of the notes document (most importantly the title).
      updateNotes((prev) => {
        if (!prev.items.some((item) => item.id === id)) return prev;
        return {
          ...prev,
          items: prev.items.filter((item) => item.id !== id),
          connectors: prev.connectors.filter((c) => c.fromId !== id && c.toId !== id),
        };
      });
      setSelectedItemId((current) => (current === id ? null : current));
      setAutoEditId((current) => (current === id ? null : current));
    },
    [updateNotes]
  );

  const handleDeleteConnector = useCallback(
    (id: string) => {
      updateNotes((prev) => {
        if (!prev.connectors.some((c) => c.id === id)) return prev;
        return { ...prev, connectors: prev.connectors.filter((c) => c.id !== id) };
      });
      setSelectedConnectorId((current) => (current === id ? null : current));
    },
    [updateNotes]
  );

  const handleChangeConnectorColor = useCallback(
    (id: string, color: string) => {
      updateNotes((prev) => {
        const connector = prev.connectors.find((c) => c.id === id);
        if (!connector || connector.color === color) return prev;
        return {
          ...prev,
          connectors: prev.connectors.map((c) => (c.id === id ? { ...c, color } : c)),
        };
      });
    },
    [updateNotes]
  );

  const handleAddItem = (type: NoteItemType) => {
    const centerX = (-viewport.x + window.innerWidth / 2) / viewport.zoom;
    const centerY = (-viewport.y + window.innerHeight / 2) / viewport.zoom;
    const width = type === 'sticky' ? NOTE_STICKY_SIZE : NOTE_CARD_WIDTH;
    const height = type === 'sticky' ? NOTE_STICKY_SIZE : NOTE_CARD_HEIGHT;

    const newItem: NoteItem = {
      id: createId(type),
      type,
      x: Math.round(centerX - width / 2 + (Math.random() * 40 - 20)),
      y: Math.round(centerY - height / 2 + (Math.random() * 40 - 20)),
      width,
      height,
      text: NEW_NOTE_TEXT[type],
      color: DEFAULT_NOTE_COLORS[type],
    };

    updateNotes((prev) => ({ ...prev, items: [...prev.items, newItem] }));
    setSelectedItemId(newItem.id);
    setSelectedConnectorId(null);
    setAutoEditId(newItem.id);
    setIsConnecting(false);
    setConnectSourceId(null);
  };

  // -------------------------------------------------------------------------
  // Selection & connecting
  // -------------------------------------------------------------------------

  const handleSelectConnector = useCallback((id: string) => {
    setSelectedConnectorId(id);
    setSelectedItemId(null);
    setIsConnecting(false);
    setConnectSourceId(null);
  }, []);

  const handleSelectItem = (id: string) => {
    if (isConnecting) {
      if (!connectSourceId) {
        setConnectSourceId(id);
        setSelectedItemId(id);
        return;
      }
      if (connectSourceId !== id) {
        const fromId = connectSourceId;
        updateNotes((prev) => {
          const duplicate = prev.connectors.some(
            (c) => (c.fromId === fromId && c.toId === id) || (c.fromId === id && c.toId === fromId)
          );
          if (duplicate) return prev;
          return {
            ...prev,
            connectors: [
              ...prev.connectors,
              { id: createId('conn'), fromId, toId: id, color: DEFAULT_CONNECTOR_COLOR },
            ],
          };
        });
      }
      setIsConnecting(false);
      setConnectSourceId(null);
      setSelectedItemId(id);
      return;
    }
    setSelectedItemId(id);
    setSelectedConnectorId(null);
  };

  const handleToggleConnect = () => {
    setIsConnecting((current) => !current);
    setConnectSourceId(null);
    setSelectedConnectorId(null);
  };

  // -------------------------------------------------------------------------
  // Dragging
  // -------------------------------------------------------------------------

  const handleStartDrag = (id: string, e: React.MouseEvent) => {
    if (isConnecting || resizingId) return;
    const item = notes.items.find((candidate) => candidate.id === id);
    if (!item) return;

    const canvasMouseX = (e.clientX - viewport.x) / viewport.zoom;
    const canvasMouseY = (e.clientY - viewport.y) / viewport.zoom;
    dragRef.current = {
      id,
      offsetX: canvasMouseX - item.x,
      offsetY: canvasMouseY - item.y,
    };
    setDraggedItemId(id);
  };

  useEffect(() => {
    if (!draggedItemId) return;

    const handleMove = (e: MouseEvent) => {
      const drag = dragRef.current;
      if (!drag) return;
      const { x: panX, y: panY, zoom } = viewRef.current;
      const newX = Math.round((e.clientX - panX) / zoom - drag.offsetX);
      const newY = Math.round((e.clientY - panY) / zoom - drag.offsetY);
      updateNotes((prev) => {
        const item = prev.items.find((candidate) => candidate.id === drag.id);
        if (!item || (item.x === newX && item.y === newY)) return prev;
        return {
          ...prev,
          items: prev.items.map((candidate) =>
            candidate.id === drag.id ? { ...candidate, x: newX, y: newY } : candidate
          ),
        };
      }, `drag:${drag.id}`);
    };

    const handleUp = () => {
      dragRef.current = null;
      setDraggedItemId(null);
    };

    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
    window.addEventListener('blur', handleUp);
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
      window.removeEventListener('blur', handleUp);
    };
  }, [draggedItemId, updateNotes]);

  // -------------------------------------------------------------------------
  // Resizing
  // -------------------------------------------------------------------------

  const handleStartResize = (id: string, e: React.MouseEvent) => {
    const item = notes.items.find((candidate) => candidate.id === id);
    if (!item) return;
    resizeRef.current = {
      id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      width: item.width,
      height: item.height,
    };
    setResizingId(id);
    setSelectedItemId(id);
    setSelectedConnectorId(null);
    setIsConnecting(false);
    setConnectSourceId(null);
  };

  useEffect(() => {
    if (!resizingId) return;

    const handleMove = (e: MouseEvent) => {
      const resize = resizeRef.current;
      if (!resize) return;
      const { zoom } = viewRef.current;
      const width = Math.max(
        NOTE_MIN_WIDTH,
        Math.round(resize.width + (e.clientX - resize.startClientX) / zoom)
      );
      const height = Math.max(
        NOTE_MIN_HEIGHT,
        Math.round(resize.height + (e.clientY - resize.startClientY) / zoom)
      );
      updateNotes((prev) => {
        const item = prev.items.find((candidate) => candidate.id === resize.id);
        if (!item || (item.width === width && item.height === height)) return prev;
        return {
          ...prev,
          items: prev.items.map((candidate) =>
            candidate.id === resize.id ? { ...candidate, width, height } : candidate
          ),
        };
      }, `resize:${resize.id}`);
    };

    const handleUp = () => {
      resizeRef.current = null;
      setResizingId(null);
    };

    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
    window.addEventListener('blur', handleUp);
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
      window.removeEventListener('blur', handleUp);
    };
  }, [resizingId, updateNotes]);

  // -------------------------------------------------------------------------
  // Keyboard: Delete / Backspace removes the selected connector or note
  // -------------------------------------------------------------------------

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Delete' && e.key !== 'Backspace') return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        target.closest('input, textarea, select, button, a, [contenteditable="true"]')
      ) {
        return;
      }
      if (selectedConnectorId) {
        e.preventDefault();
        handleDeleteConnector(selectedConnectorId);
      } else if (selectedItemId) {
        e.preventDefault();
        handleDeleteItem(selectedItemId);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedItemId, selectedConnectorId, handleDeleteItem, handleDeleteConnector]);

  // -------------------------------------------------------------------------
  // Connector colour toolbar positioning
  // -------------------------------------------------------------------------

  const selectedConnectorInfo = useMemo(() => {
    if (!selectedConnectorId) return null;
    const connector = notes.connectors.find((c) => c.id === selectedConnectorId);
    if (!connector) return null;
    const from = notes.items.find((item) => item.id === connector.fromId);
    const to = notes.items.find((item) => item.id === connector.toId);
    if (!from || !to) return null;
    return { connector, midpoint: getConnectorMidpoint(from, to) };
  }, [selectedConnectorId, notes.connectors, notes.items]);

  return (
    <>
      {/* Floating creation toolbar on the left */}
      <div
        className="absolute left-4 xl:left-6 top-20 z-40 flex flex-col gap-2 bg-white/95 backdrop-blur-md p-2 rounded-2xl shadow-md border border-slate-200"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => handleAddItem('sticky')}
          className="flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 transition cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
          title="Add Sticky Note"
        >
          <StickyNote className="w-4 h-4 text-amber-600" />
          <span>Sticky</span>
        </button>

        <button
          type="button"
          onClick={() => handleAddItem('card')}
          className="flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 transition cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
          title="Add Card"
        >
          <Square className="w-4 h-4 text-slate-500" />
          <span>Card</span>
        </button>

        <div className="w-full h-px bg-slate-200 my-0.5" />

        <button
          type="button"
          onClick={handleToggleConnect}
          aria-pressed={isConnecting}
          className={`flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-xl transition cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 ${
            isConnecting ? 'bg-indigo-600 text-white' : 'hover:bg-slate-100 text-slate-600'
          }`}
          title="Connect two notes"
        >
          <Link2 className="w-4 h-4" />
          <span>
            {isConnecting ? (connectSourceId ? 'Pick target' : 'Pick source') : 'Connect'}
          </span>
        </button>
      </div>

      {/* Notes & connectors layer */}
      <div
        ref={layerRef}
        style={{
          transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})`,
          transformOrigin: '0 0',
        }}
        className="absolute top-0 left-0 w-0 h-0 pointer-events-auto"
      >
        {/* SVG connectors */}
        <svg
          aria-hidden="true"
          className="overflow-visible pointer-events-none"
          style={{ position: 'absolute', top: 0, left: 0 }}
        >
          <NotesConnectors
            items={notes.items}
            connectors={notes.connectors}
            selectedConnectorId={selectedConnectorId}
            onSelectConnector={handleSelectConnector}
            onDeleteConnector={handleDeleteConnector}
          />
        </svg>

        {/* Notes */}
        {notes.items.map((item) => (
          <NoteItemComponent
            key={item.id}
            item={item}
            isSelected={selectedItemId === item.id}
            isConnectSource={connectSourceId === item.id}
            isConnecting={isConnecting}
            autoEdit={autoEditId === item.id}
            onAutoEditConsumed={clearAutoEdit}
            onSelect={handleSelectItem}
            onUpdateText={handleUpdateText}
            onDelete={handleDeleteItem}
            onStartDrag={handleStartDrag}
            onStartResize={handleStartResize}
            onChangeColor={handleChangeColor}
          />
        ))}

        {/* Floating colour picker for the selected connector */}
        {selectedConnectorInfo && (
          <div
            style={{
              position: 'absolute',
              left: selectedConnectorInfo.midpoint.x,
              top: selectedConnectorInfo.midpoint.y - 46,
              transform: 'translateX(-50%)',
            }}
            className="flex items-center gap-1.5 bg-white/95 backdrop-blur-md px-2 py-1.5 rounded-xl shadow-lg border border-slate-200 z-30"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            role="toolbar"
            aria-label="Connector colour"
          >
            {CONNECTOR_COLOR_PALETTE.map((color) => (
              <button
                key={color.name}
                type="button"
                title={`Connector color: ${color.name}`}
                aria-label={`Connector color ${color.name}`}
                onClick={() =>
                  handleChangeConnectorColor(selectedConnectorInfo.connector.id, color.value)
                }
                style={{ backgroundColor: color.value }}
                className={`w-4 h-4 rounded-full border transition-transform hover:scale-125 cursor-pointer ${
                  (selectedConnectorInfo.connector.color ?? DEFAULT_CONNECTOR_COLOR) === color.value
                    ? 'border-slate-800 scale-110 shadow-sm'
                    : 'border-slate-300'
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </>
  );
};
