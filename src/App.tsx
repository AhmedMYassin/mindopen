import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ViewMode, WorkspaceData } from './types';
import {
  DEFAULT_MAP_TITLE,
  DEFAULT_NOTES_TITLE,
  HISTORY_COALESCE_MS,
  HISTORY_LIMIT,
  PERSIST_DEBOUNCE_MS,
  ROOT_ID,
  WHEEL_ZOOM_IN,
  WHEEL_ZOOM_OUT,
  ZOOM_BUTTON_STEP,
} from './constants';
import { INITIAL_MIND_MAP } from './initialData';
import { computeMindMapLayout, getMindMapBounds } from './layout';
import { flattenTree } from './treeUtils';
import {
  buildExportPayload,
  loadViewMode,
  loadWorkspace,
  parseImport,
  saveViewMode,
  saveWorkspace,
} from './storage';
import { getNotesBounds } from './notesGeometry';
import { useHistory } from './hooks/useHistory';
import { useViewport } from './hooks/useViewport';
import { useMindMapTree, UpdateMap } from './hooks/useMindMapTree';
import { MindMapCanvas } from './MindMapCanvas';
import { NotesView, UpdateNotes } from './NotesView';
import { TopBar } from './TopBar';
import { ViewToolbar } from './ViewToolbar';
import { ShortcutsPanel } from './ShortcutsPanel';
import { X } from 'lucide-react';

export const App: React.FC = () => {
  // --- Initial workspace load (validates + migrates saved data) -------------
  const [loaded] = useState(() => loadWorkspace());
  const [viewMode, setViewMode] = useState<ViewMode>(() => loadViewMode());
  const [loadingWarning, setLoadingWarning] = useState<string | undefined>(loaded.warning);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [deselectSignal, setDeselectSignal] = useState(0);

  // --- Shared, undoable workspace document -----------------------------------
  const {
    present: workspace,
    set: setDoc,
    undo: undoHistory,
    redo: redoHistory,
    canUndo,
    canRedo,
  } = useHistory<WorkspaceData>(loaded.workspace, {
    limit: HISTORY_LIMIT,
    coalesceMs: HISTORY_COALESCE_MS,
  });
  const { map, mapTitle, notes } = workspace;

  // Latest workspace for async callbacks (file import).
  const workspaceRef = useRef(workspace);
  useEffect(() => {
    workspaceRef.current = workspace;
  }, [workspace]);

  // --- De-bounced persistence -------------------------------------------------
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const error = saveWorkspace(workspace);
      setStorageError(
        error
          ? 'Changes can’t be saved in this browser (storage is unavailable or full). Export your work to keep it.'
          : null
      );
    }, PERSIST_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [workspace]);

  // Flush pending changes when the tab is closed or hidden, so the debounce
  // above can never lose the last edit.
  useEffect(() => {
    const flush = () => {
      saveWorkspace(workspaceRef.current);
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    window.addEventListener('pagehide', flush);
    window.addEventListener('beforeunload', flush);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('pagehide', flush);
      window.removeEventListener('beforeunload', flush);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  useEffect(() => {
    saveViewMode(viewMode);
  }, [viewMode]);

  // --- Document update helpers ------------------------------------------------
  const updateMap = useCallback<UpdateMap>(
    (updater, coalesceKey) => {
      setDoc(
        (prev) => {
          const nextMap = updater(prev.map);
          return nextMap === prev.map ? prev : { ...prev, map: nextMap };
        },
        coalesceKey ? `map:${coalesceKey}` : undefined
      );
    },
    [setDoc]
  );

  const updateNotes = useCallback<UpdateNotes>(
    (updater, coalesceKey) => {
      setDoc(
        (prev) => {
          const nextNotes = updater(prev.notes);
          return nextNotes === prev.notes ? prev : { ...prev, notes: nextNotes };
        },
        coalesceKey ? `notes:${coalesceKey}` : undefined
      );
    },
    [setDoc]
  );

  const updateMapTitle = useCallback(
    (title: string) => {
      setDoc((prev) => (prev.mapTitle === title ? prev : { ...prev, mapTitle: title }), 'mapTitle');
    },
    [setDoc]
  );

  const updateNotesTitle = useCallback(
    (title: string) => {
      setDoc(
        (prev) =>
          prev.notes.title === title ? prev : { ...prev, notes: { ...prev.notes, title } },
        'notesTitle'
      );
    },
    [setDoc]
  );

  // --- Mind map state -----------------------------------------------------------
  const mapApi = useMindMapTree(map, updateMap);
  const {
    selectedNodeId,
    setSelectedNodeId,
    autoEditNodeId,
    clearAutoEdit,
    addChild,
    addSibling,
    updateText,
    deleteNode,
  } = mapApi;

  const layoutRoot = useMemo(() => computeMindMapLayout(map), [map]);
  const renderedNodes = useMemo(() => flattenTree(layoutRoot), [layoutRoot]);

  // --- Viewport (per view mode) ---------------------------------------------------
  const { viewport, zoomAt, zoomBy, setPan, fitBounds, resetZoom, resetViewport } =
    useViewport(viewMode);

  const containerRef = useRef<HTMLDivElement>(null);

  // Native, non-passive wheel listener so preventDefault actually works.
  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      zoomAt(e.clientX, e.clientY, e.deltaY < 0 ? WHEEL_ZOOM_IN : WHEEL_ZOOM_OUT);
    };
    element.addEventListener('wheel', handleWheel, { passive: false });
    return () => element.removeEventListener('wheel', handleWheel);
  }, [zoomAt]);

  // --- Canvas panning -------------------------------------------------------------
  const [isPanning, setIsPanning] = useState(false);
  const panStartRef = useRef<{
    clientX: number;
    clientY: number;
    originX: number;
    originY: number;
  } | null>(null);
  const justPannedRef = useRef(false);

  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.button !== 1) return;
    // Only start panning on the empty canvas, never on controls or items.
    if (e.target !== e.currentTarget) return;
    justPannedRef.current = false;
    panStartRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      originX: viewport.x,
      originY: viewport.y,
    };
    setIsPanning(true);
    containerRef.current?.focus({ preventScroll: true });
  };

  useEffect(() => {
    if (!isPanning) return;
    const handleMove = (e: MouseEvent) => {
      const start = panStartRef.current;
      if (!start) return;
      const dx = e.clientX - start.clientX;
      const dy = e.clientY - start.clientY;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) justPannedRef.current = true;
      setPan(start.originX + dx, start.originY + dy);
    };
    const handleUp = () => {
      panStartRef.current = null;
      setIsPanning(false);
    };
    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
    window.addEventListener('blur', handleUp);
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
      window.removeEventListener('blur', handleUp);
    };
  }, [isPanning, setPan]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    if (justPannedRef.current) {
      justPannedRef.current = false;
      return;
    }
    if (viewMode === 'mindmap') {
      setSelectedNodeId(ROOT_ID);
    } else {
      setDeselectSignal((n) => n + 1);
    }
  };

  // --- Undo / redo ---------------------------------------------------------------
  const handleUndo = useCallback(() => {
    clearAutoEdit();
    undoHistory();
  }, [clearAutoEdit, undoHistory]);

  const handleRedo = useCallback(() => {
    clearAutoEdit();
    redoHistory();
  }, [clearAutoEdit, redoHistory]);

  // --- Keyboard shortcuts ----------------------------------------------------------
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target instanceof HTMLElement ? e.target : null;
      const inField =
        !!target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      // Inputs keep their native undo/typing behaviour.
      if (inField) return;

      const mod = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();

      if (mod && key === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if (mod && key === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }

      if (e.key === 'Escape') {
        setShowShortcuts(false);
        if (viewMode === 'mindmap') setSelectedNodeId(ROOT_ID);
        else setDeselectSignal((n) => n + 1);
        return;
      }

      if (viewMode !== 'mindmap') return;

      // Leave native keyboard behaviour of toolbar controls and links intact.
      const control = target?.closest(
        'button, a, input, textarea, select, [contenteditable="true"]'
      ) as HTMLElement | null;
      if (control && !control.hasAttribute('data-node-main')) return;

      if (e.key === 'Tab') {
        e.preventDefault();
        addChild(selectedNodeId);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (selectedNodeId === ROOT_ID) addChild(ROOT_ID);
        else addSibling(selectedNodeId);
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedNodeId !== ROOT_ID) {
          e.preventDefault();
          deleteNode(selectedNodeId);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    viewMode,
    selectedNodeId,
    addChild,
    addSibling,
    deleteNode,
    handleUndo,
    handleRedo,
    setSelectedNodeId,
  ]);

  // --- Toolbar actions ---------------------------------------------------------------
  const handleFit = useCallback(() => {
    if (viewMode === 'mindmap') {
      fitBounds(getMindMapBounds(layoutRoot));
    } else {
      const bounds = getNotesBounds(notes.items);
      if (bounds) fitBounds(bounds);
      else resetViewport();
    }
  }, [viewMode, layoutRoot, notes.items, fitBounds, resetViewport]);

  const handleClear = () => {
    if (viewMode === 'mindmap') {
      if (!window.confirm('Reset the mind map to the starter template? You can undo this.')) {
        return;
      }
      setDoc((prev) => ({ ...prev, map: INITIAL_MIND_MAP }));
      setSelectedNodeId(ROOT_ID);
    } else {
      if (!window.confirm('Clear all notes and connections? You can undo this.')) return;
      setDoc((prev) => ({
        ...prev,
        notes: { ...prev.notes, items: [], connectors: [] },
      }));
    }
    clearAutoEdit();
    setDeselectSignal((n) => n + 1);
    resetViewport();
  };

  const handleExport = useCallback(() => {
    const payload = buildExportPayload(workspaceRef.current);
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `mindopen-${viewMode}-${Date.now()}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  }, [viewMode]);

  const handleImportFile = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = typeof event.target?.result === 'string' ? event.target.result : '';
        const result = parseImport(text, workspaceRef.current);
        if (!result.ok) {
          window.alert(result.error);
          return;
        }
        // One undoable step for the whole import.
        setDoc(result.workspace);
        clearAutoEdit();
        setSelectedNodeId(ROOT_ID);
        setDeselectSignal((n) => n + 1);
        resetViewport();
      };
      reader.onerror = () => window.alert('Could not read that file.');
      reader.readAsText(file, 'UTF-8');
    },
    [clearAutoEdit, resetViewport, setDoc, setSelectedNodeId]
  );

  // --- Derived view props ---------------------------------------------------------------
  const currentTitle = viewMode === 'mindmap' ? mapTitle : notes.title;

  const handleSaveTitle = useCallback(
    (title: string) => {
      if (viewMode === 'mindmap') updateMapTitle(title);
      else updateNotesTitle(title);
    },
    [viewMode, updateMapTitle, updateNotesTitle]
  );

  const notifyDismiss = loadingWarning !== undefined;
  const bannerMessage = loadingWarning ?? storageError;

  return (
    <div
      ref={containerRef}
      tabIndex={-1}
      className={`relative w-screen h-screen canvas-grid overflow-hidden select-none outline-none ${
        isPanning ? 'cursor-grabbing' : 'cursor-grab'
      }`}
      onMouseDown={handleCanvasMouseDown}
      onClick={handleCanvasClick}
    >
      <TopBar
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        title={currentTitle}
        fallbackTitle={viewMode === 'mindmap' ? DEFAULT_MAP_TITLE : DEFAULT_NOTES_TITLE}
        onSaveTitle={handleSaveTitle}
      />

      <ViewToolbar
        viewMode={viewMode}
        selectedNodeId={selectedNodeId}
        zoom={viewport.zoom}
        canUndo={canUndo}
        canRedo={canRedo}
        shortcutsOpen={showShortcuts}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onAddChild={() => addChild(selectedNodeId)}
        onDeleteNode={() => deleteNode(selectedNodeId)}
        onZoomIn={() => zoomBy(ZOOM_BUTTON_STEP)}
        onZoomOut={() => zoomBy(-ZOOM_BUTTON_STEP)}
        onResetZoom={resetZoom}
        onFit={handleFit}
        onClear={handleClear}
        onImportFile={handleImportFile}
        onExport={handleExport}
        onToggleShortcuts={() => setShowShortcuts((open) => !open)}
      />

      {showShortcuts && <ShortcutsPanel viewMode={viewMode} />}

      {viewMode === 'mindmap' ? (
        <MindMapCanvas
          layoutRoot={layoutRoot}
          nodes={renderedNodes}
          viewport={viewport}
          selectedNodeId={selectedNodeId}
          autoEditNodeId={autoEditNodeId}
          onAutoEditConsumed={clearAutoEdit}
          onSelectNode={setSelectedNodeId}
          onUpdateText={updateText}
          onAddChild={addChild}
          onDeleteNode={deleteNode}
        />
      ) : (
        <NotesView
          notes={notes}
          updateNotes={updateNotes}
          viewport={viewport}
          deselectSignal={deselectSignal}
        />
      )}

      {bannerMessage && (
        <div
          role="alert"
          className="absolute bottom-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 max-w-xl rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900 shadow-md"
        >
          <span>{bannerMessage}</span>
          {notifyDismiss && (
            <button
              type="button"
              onClick={() => setLoadingWarning(undefined)}
              aria-label="Dismiss warning"
              className="p-1 rounded-lg hover:bg-amber-100 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}
    </div>
  );
};
