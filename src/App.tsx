import React, { useState, useEffect, useRef, useCallback } from 'react';
import { MindMapNode, BRANCH_COLORS, ViewMode, BoardData } from './types';
import { INITIAL_MIND_MAP } from './initialData';
import { INITIAL_BOARD_DATA } from './initialBoardData';
import { computeMindMapLayout } from './layout';
import { NodeComponent } from './NodeComponent';
import { ConnectorLines } from './ConnectorLines';
import { BoardView } from './BoardView';
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Download,
  Upload,
  Plus,
  Trash2,
  HelpCircle,
  Network,
  LayoutGrid,
  Pencil,
  Check,
} from 'lucide-react';

const MINDMAP_STORAGE_KEY = 'mindopen_data';
const MINDMAP_TITLE_STORAGE_KEY = 'mindopen_map_title';
const BOARD_STORAGE_KEY = 'mindopen_board_data';
const VIEWMODE_STORAGE_KEY = 'mindopen_view_mode';

export const App: React.FC = () => {
  // View mode switcher: Mind Map vs Board View
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    return (localStorage.getItem(VIEWMODE_STORAGE_KEY) as ViewMode) || 'mindmap';
  });

  // Mind map tree state
  const [data, setData] = useState<MindMapNode>(() => {
    const saved = localStorage.getItem(MINDMAP_STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (err) {
        console.error('Failed to parse saved mind map data', err);
      }
    }
    return INITIAL_MIND_MAP;
  });

  // Independent mind map view title (unlinked from central topic node text)
  const [mapTitle, setMapTitle] = useState<string>(() => {
    return localStorage.getItem(MINDMAP_TITLE_STORAGE_KEY) || 'My Mind Map';
  });

  // Board state
  const [boardData, setBoardData] = useState<BoardData>(() => {
    const saved = localStorage.getItem(BOARD_STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (err) {
        console.error('Failed to parse saved board data', err);
      }
    }
    return INITIAL_BOARD_DATA;
  });

  const [selectedNodeId, setSelectedNodeId] = useState<string>('root');
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({
    x: window.innerWidth / 2,
    y: window.innerHeight / 2,
  });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [showShortcuts, setShowShortcuts] = useState(false);

  // Editable titles
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleInput, setTitleInput] = useState('');
  const titleInputRef = useRef<HTMLInputElement>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Active view title
  const currentTitle = viewMode === 'mindmap' ? mapTitle : boardData.title || 'Mind View Board';

  useEffect(() => {
    setTitleInput(currentTitle);
  }, [currentTitle, viewMode]);

  useEffect(() => {
    if (isEditingTitle && titleInputRef.current) {
      titleInputRef.current.focus();
      titleInputRef.current.select();
    }
  }, [isEditingTitle]);

  const handleSaveTitle = () => {
    setIsEditingTitle(false);
    const trimmed = titleInput.trim();
    if (viewMode === 'mindmap') {
      const nextTitle = trimmed || 'My Mind Map';
      setMapTitle(nextTitle);
    } else {
      const nextTitle = trimmed || 'Mind View Board';
      setBoardData((prev) => ({ ...prev, title: nextTitle }));
    }
  };

  // Compute layout geometry whenever tree data changes
  const layoutRoot = React.useMemo(() => {
    return computeMindMapLayout(data);
  }, [data]);

  // Save changes to localStorage
  useEffect(() => {
    localStorage.setItem(MINDMAP_STORAGE_KEY, JSON.stringify(data));
  }, [data]);

  useEffect(() => {
    localStorage.setItem(MINDMAP_TITLE_STORAGE_KEY, mapTitle);
  }, [mapTitle]);

  useEffect(() => {
    localStorage.setItem(BOARD_STORAGE_KEY, JSON.stringify(boardData));
  }, [boardData]);

  useEffect(() => {
    localStorage.setItem(VIEWMODE_STORAGE_KEY, viewMode);
  }, [viewMode]);

  // Helper to find a node by ID
  const findNode = useCallback((node: MindMapNode, id: string): MindMapNode | null => {
    if (node.id === id) return node;
    for (const child of node.children) {
      const found = findNode(child, id);
      if (found) return found;
    }
    return null;
  }, []);

  // Helper to find parent of a node
  const findParent = useCallback((node: MindMapNode, id: string): MindMapNode | null => {
    for (const child of node.children) {
      if (child.id === id) return node;
      const found = findParent(child, id);
      if (found) return found;
    }
    return null;
  }, []);

  // Update text of node
  const handleUpdateText = useCallback((id: string, text: string) => {
    setData((prev) => {
      const updateRecursive = (node: MindMapNode): MindMapNode => {
        if (node.id === id) {
          return { ...node, text };
        }
        return {
          ...node,
          children: node.children.map(updateRecursive),
        };
      };
      return updateRecursive(prev);
    });
  }, []);

  // Add Child
  const handleAddChild = useCallback(
    (parentId: string) => {
      const newId = `node-${Date.now()}`;
      setData((prev) => {
        const targetParent = findNode(prev, parentId);
        if (!targetParent) return prev;

        // Determine side & color
        let side = targetParent.side;
        let color = targetParent.color;

        if (parentId === 'root') {
          // Distribute side equally
          const leftCount = targetParent.children.filter((c) => c.side === 'left').length;
          const rightCount = targetParent.children.filter((c) => c.side === 'right').length;
          side = leftCount <= rightCount ? 'left' : 'right';

          const colorKeys = Object.keys(BRANCH_COLORS);
          color = colorKeys[targetParent.children.length % colorKeys.length];
        }

        const newNode: MindMapNode = {
          id: newId,
          text: 'New Idea',
          parentId,
          side,
          color,
          children: [],
        };

        const appendRecursive = (node: MindMapNode): MindMapNode => {
          if (node.id === parentId) {
            return { ...node, children: [...node.children, newNode] };
          }
          return {
            ...node,
            children: node.children.map(appendRecursive),
          };
        };

        return appendRecursive(prev);
      });
      setSelectedNodeId(newId);
    },
    [findNode]
  );

  // Add Sibling
  const handleAddSibling = useCallback(
    (nodeId: string) => {
      if (nodeId === 'root') return;
      const parent = findParent(data, nodeId);
      if (parent) {
        handleAddChild(parent.id);
      }
    },
    [data, findParent, handleAddChild]
  );

  // Delete Node
  const handleDeleteNode = useCallback((nodeId: string) => {
    if (nodeId === 'root') return;
    setData((prev) => {
      const deleteRecursive = (node: MindMapNode): MindMapNode => {
        return {
          ...node,
          children: node.children.filter((c) => c.id !== nodeId).map(deleteRecursive),
        };
      };
      return deleteRecursive(prev);
    });
    setSelectedNodeId('root');
  }, []);

  // Keyboard Shortcuts for MindMap (Tab for child, Enter for sibling, Delete/Backspace for removal)
  useEffect(() => {
    if (viewMode !== 'mindmap') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)) {
        return;
      }

      if (e.key === 'Tab') {
        e.preventDefault();
        if (selectedNodeId) {
          handleAddChild(selectedNodeId);
        }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (selectedNodeId && selectedNodeId !== 'root') {
          handleAddSibling(selectedNodeId);
        } else if (selectedNodeId === 'root') {
          handleAddChild('root');
        }
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedNodeId && selectedNodeId !== 'root') {
          e.preventDefault();
          handleDeleteNode(selectedNodeId);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [viewMode, selectedNodeId, handleAddChild, handleAddSibling, handleDeleteNode]);

  // Mouse wheel zoom
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const zoomFactor = e.deltaY < 0 ? 1.08 : 0.92;
    setZoom((prev) => Math.min(Math.max(prev * zoomFactor, 0.3), 2.5));
  };

  // Canvas pan drag
  const handleMouseDown = (e: React.MouseEvent) => {
    // Only drag canvas if left click or middle click directly on the canvas
    if (e.button === 0 || e.button === 1) {
      setIsDragging(true);
      setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDragging) {
      setPan({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y,
      });
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Reset to default template
  const handleResetTemplate = () => {
    if (viewMode === 'mindmap') {
      if (window.confirm('Reset mind map to default template? Unsaved changes will be lost.')) {
        setData(INITIAL_MIND_MAP);
        setSelectedNodeId('root');
        setPan({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
        setZoom(1);
      }
    } else {
      if (window.confirm('Clear all cards and sticky notes from the board?')) {
        setBoardData({
          title: boardData.title || 'Mind View Board',
          items: [],
          connectors: [],
        });
        setPan({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
        setZoom(1);
      }
    }
  };

  // Export JSON (exports both views or active view payload)
  const handleExportJSON = () => {
    const payload = {
      mindmap: data,
      mapTitle,
      board: boardData,
      version: 1,
      exportedAt: new Date().toISOString(),
    };
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(payload, null, 2));
    const dlAnchorElem = document.createElement('a');
    dlAnchorElem.setAttribute('href', dataStr);
    dlAnchorElem.setAttribute('download', `mindopen-${viewMode}-${Date.now()}.json`);
    dlAnchorElem.click();
  };

  // Import / Load JSON
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileReader = new FileReader();
    if (e.target.files && e.target.files[0]) {
      fileReader.readAsText(e.target.files[0], 'UTF-8');
      fileReader.onload = (event) => {
        try {
          const parsed = JSON.parse(event.target?.result as string);
          // Check if unified format or legacy mind map format
          if (parsed.mindmap && parsed.board) {
            setData(parsed.mindmap);
            if (parsed.mapTitle) setMapTitle(parsed.mapTitle);
            setBoardData(parsed.board);
            setSelectedNodeId(parsed.mindmap.id || 'root');
          } else if (parsed && parsed.id && Array.isArray(parsed.children)) {
            setData(parsed);
            setSelectedNodeId(parsed.id);
          } else if (parsed && Array.isArray(parsed.items)) {
            setBoardData(parsed);
          } else {
            alert('Unrecognized JSON format.');
            return;
          }
          setPan({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
          setZoom(1);
        } catch (err) {
          alert('Could not parse uploaded JSON file.');
          console.error(err);
        }
      };
    }
    if (e.target) e.target.value = '';
  };

  // Flatten nodes for rendering
  const flattenNodes = (node: MindMapNode): MindMapNode[] => {
    let list: MindMapNode[] = [node];
    if (node.children) {
      for (const child of node.children) {
        list = list.concat(flattenNodes(child));
      }
    }
    return list;
  };

  const allRenderedNodes = React.useMemo(() => {
    return flattenNodes(layoutRoot);
  }, [layoutRoot]);

  return (
    <div
      ref={containerRef}
      className="relative w-screen h-screen canvas-grid overflow-hidden cursor-grab active:cursor-grabbing select-none"
      onWheel={handleWheel}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onClick={(e) => {
        if (e.target === containerRef.current && viewMode === 'mindmap') {
          setSelectedNodeId('root');
        }
      }}
    >
      {/* Top Header Bar */}
      <div className="absolute top-4 left-6 z-50 flex items-center gap-3 bg-white/90 backdrop-blur-md px-4 py-2 rounded-2xl shadow-sm border border-slate-200">
        <div className="w-6 h-6 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-bold text-xs">
          M
        </div>
        <span className="font-semibold text-slate-800 text-sm tracking-tight">MindOpen</span>

        <div className="w-px h-4 bg-slate-200 mx-1" />

        {/* View Mode Toggle Pill */}
        <div className="flex items-center bg-slate-100 p-0.5 rounded-xl border border-slate-200">
          <button
            onClick={() => setViewMode('mindmap')}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
              viewMode === 'mindmap'
                ? 'bg-white text-indigo-600 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Network className="w-3.5 h-3.5" />
            Mind Map
          </button>
          <button
            onClick={() => setViewMode('board')}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
              viewMode === 'board'
                ? 'bg-white text-indigo-600 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            Mind View
          </button>
        </div>

        <div className="w-px h-4 bg-slate-200 mx-1" />

        {/* Visible Title for Current Map / Board */}
        <div className="flex items-center gap-1.5 group">
          {isEditingTitle ? (
            <div className="flex items-center gap-1">
              <input
                ref={titleInputRef}
                type="text"
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
                onBlur={handleSaveTitle}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSaveTitle();
                  if (e.key === 'Escape') {
                    setIsEditingTitle(false);
                    setTitleInput(currentTitle);
                  }
                }}
                className="text-xs font-medium text-slate-800 bg-slate-100 px-2 py-1 rounded-lg border border-indigo-400 outline-none w-44"
                placeholder="Enter title..."
              />
              <button
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleSaveTitle();
                }}
                className="p-1 text-emerald-600 hover:bg-emerald-50 rounded-md transition cursor-pointer"
                title="Save Title"
              >
                <Check className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div
              onClick={() => setIsEditingTitle(true)}
              className="flex items-center gap-1.5 px-2 py-1 rounded-lg hover:bg-slate-100 transition cursor-pointer"
              title="Click to rename"
            >
              <span className="text-xs font-medium text-slate-700 max-w-[180px] truncate">
                {currentTitle}
              </span>
              <Pencil className="w-3 h-3 text-slate-400 opacity-60 group-hover:opacity-100 group-hover:text-slate-600 transition" />
            </div>
          )}
        </div>
      </div>

      {/* Floating Action Bar */}
      <div className="absolute top-4 right-6 z-50 flex items-center gap-1.5 bg-white/90 backdrop-blur-md px-3 py-1.5 rounded-2xl shadow-sm border border-slate-200">
        {viewMode === 'mindmap' && (
          <>
            <button
              onClick={() => handleAddChild(selectedNodeId || 'root')}
              className="flex items-center gap-1 text-xs font-medium px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Child
            </button>

            {selectedNodeId && selectedNodeId !== 'root' && (
              <button
                onClick={() => handleDeleteNode(selectedNodeId)}
                className="flex items-center gap-1 text-xs font-medium px-2.5 py-1.5 rounded-xl hover:bg-rose-50 text-rose-600 transition"
                title="Delete Selected Node"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}

            <div className="w-px h-5 bg-slate-200 mx-1" />
          </>
        )}

        <button
          onClick={() => setZoom((z) => Math.min(z + 0.1, 2.5))}
          className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg transition"
          title="Zoom In"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <span className="text-xs font-mono font-medium text-slate-500 w-9 text-center">
          {Math.round(zoom * 100)}%
        </span>
        <button
          onClick={() => setZoom((z) => Math.max(z - 0.1, 0.3))}
          className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg transition"
          title="Zoom Out"
        >
          <ZoomOut className="w-4 h-4" />
        </button>

        <div className="w-px h-5 bg-slate-200 mx-1" />

        <button
          onClick={handleResetTemplate}
          className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg transition"
          title="Reset View"
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        {/* Load JSON */}
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept=".json,application/json"
          className="hidden"
        />
        <button
          onClick={() => fileInputRef.current?.click()}
          className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg transition"
          title="Load JSON"
        >
          <Upload className="w-4 h-4" />
        </button>

        {/* Export JSON */}
        <button
          onClick={handleExportJSON}
          className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg transition"
          title="Export JSON"
        >
          <Download className="w-4 h-4" />
        </button>

        <button
          onClick={() => setShowShortcuts(!showShortcuts)}
          className={`p-1.5 rounded-lg transition ${
            showShortcuts ? 'bg-indigo-50 text-indigo-600' : 'text-slate-600 hover:bg-slate-100'
          }`}
          title="Keyboard Shortcuts"
        >
          <HelpCircle className="w-4 h-4" />
        </button>
      </div>

      {/* Shortcuts Modal Card */}
      {showShortcuts && (
        <div className="absolute top-18 right-6 z-50 bg-white/95 backdrop-blur-md p-4 rounded-2xl shadow-xl border border-slate-200 w-72 text-xs">
          <div className="font-semibold text-slate-800 mb-2">Shortcuts & Tips</div>
          {viewMode === 'mindmap' ? (
            <ul className="space-y-1.5 text-slate-600">
              <li className="flex justify-between">
                <span>Add Child:</span>
                <kbd className="px-1.5 py-0.5 bg-slate-100 border border-slate-300 rounded font-mono">Tab</kbd>
              </li>
              <li className="flex justify-between">
                <span>Add Sibling:</span>
                <kbd className="px-1.5 py-0.5 bg-slate-100 border border-slate-300 rounded font-mono">Enter</kbd>
              </li>
              <li className="flex justify-between">
                <span>Delete Node:</span>
                <kbd className="px-1.5 py-0.5 bg-slate-100 border border-slate-300 rounded font-mono">Backspace</kbd>
              </li>
              <li className="flex justify-between">
                <span>Edit Text:</span>
                <span className="font-medium text-slate-700">Double Click</span>
              </li>
              <li className="flex justify-between">
                <span>Pan Canvas:</span>
                <span className="font-medium text-slate-700">Click & Drag</span>
              </li>
              <li className="flex justify-between">
                <span>Zoom Canvas:</span>
                <span className="font-medium text-slate-700">Scroll Wheel</span>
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
                <span className="font-medium text-slate-700">Drag & Drop</span>
              </li>
              <li className="flex justify-between">
                <span>Connect Notes:</span>
                <span className="font-medium text-slate-700">Connect tool</span>
              </li>
              <li className="flex justify-between">
                <span>Change Color:</span>
                <span className="font-medium text-slate-700">Select & pick color</span>
              </li>
              <li className="flex justify-between">
                <span>Delete Item:</span>
                <kbd className="px-1.5 py-0.5 bg-slate-100 border border-slate-300 rounded font-mono">Delete</kbd>
              </li>
              <li className="flex justify-between">
                <span>Edit Text:</span>
                <span className="font-medium text-slate-700">Double Click</span>
              </li>
              <li className="flex justify-between">
                <span>Pan Canvas:</span>
                <span className="font-medium text-slate-700">Click & Drag Background</span>
              </li>
            </ul>
          )}
        </div>
      )}

      {/* RENDER VIEW: MIND MAP OR BOARD */}
      {viewMode === 'mindmap' ? (
        <div
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: '0 0',
          }}
          className="absolute top-0 left-0 w-0 h-0 pointer-events-auto"
        >
          {/* SVG Bezier Connectors Layer */}
          <svg
            className="overflow-visible pointer-events-none"
            style={{ position: 'absolute', top: 0, left: 0 }}
          >
            <ConnectorLines root={layoutRoot} />
          </svg>

          {/* Nodes Layer */}
          {allRenderedNodes.map((node) => (
            <NodeComponent
              key={node.id}
              node={node}
              isSelected={selectedNodeId === node.id}
              onSelect={(id) => setSelectedNodeId(id)}
              onUpdateText={handleUpdateText}
              onAddChild={handleAddChild}
              onDeleteNode={handleDeleteNode}
            />
          ))}
        </div>
      ) : (
        <BoardView
          boardData={boardData}
          onChangeBoardData={setBoardData}
          zoom={zoom}
          pan={pan}
        />
      )}
    </div>
  );
};
