import {
  BRANCH_COLORS,
  MindMapNode,
  NoteConnector,
  NoteItem,
  NoteItemType,
  NotesData,
  ViewMode,
  WorkspaceData,
} from './types';
import {
  DATA_VERSION,
  DEFAULT_MAP_TITLE,
  DEFAULT_NOTE_COLORS,
  DEFAULT_NOTES_TITLE,
  LEGACY_NOTES_VIEW_MODE,
  LEGACY_STORAGE_KEYS,
  NOTE_CARD_HEIGHT,
  NOTE_CARD_WIDTH,
  NOTE_STICKY_SIZE,
  STORAGE_KEYS,
} from './constants';
import { INITIAL_MIND_MAP } from './initialData';
import { INITIAL_NOTES_DATA } from './initialNotesData';
import { ensureUniqueIds } from './treeUtils';
import { createId } from './utils/id';

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

// ---------------------------------------------------------------------------
// Normalisation / validation (never throws; returns null for unusable input)
// ---------------------------------------------------------------------------

export function normalizeMindMapNode(
  raw: unknown,
  depth = 0,
  seen: Set<string> = new Set()
): MindMapNode | null {
  if (!isRecord(raw) || depth > 200) return null;
  if (!isNonEmptyString(raw.id) || typeof raw.text !== 'string') return null;
  if (seen.has(raw.id)) return null;
  seen.add(raw.id);

  const childrenRaw = Array.isArray(raw.children) ? raw.children : [];
  const children: MindMapNode[] = [];
  for (const candidate of childrenRaw) {
    const child = normalizeMindMapNode(candidate, depth + 1, seen);
    if (child) children.push(child);
  }

  const node: MindMapNode = { id: raw.id, text: raw.text, children };
  if (raw.side === 'left' || raw.side === 'right') node.side = raw.side;
  if (
    typeof raw.color === 'string' &&
    Object.prototype.hasOwnProperty.call(BRANCH_COLORS, raw.color)
  ) {
    node.color = raw.color;
  }
  return node;
}

export function normalizeMindMap(raw: unknown): MindMapNode | null {
  const root = normalizeMindMapNode(raw);
  if (!root) return null;
  const unique = ensureUniqueIds(root, createId);
  // Branch side/colour only make sense on non-root nodes.
  return { ...unique, side: undefined, color: undefined };
}

export function normalizeNoteItem(raw: unknown): NoteItem | null {
  if (!isRecord(raw)) return null;
  if (!isNonEmptyString(raw.id)) return null;

  let type: NoteItemType;
  if (raw.type === 'sticky' || raw.type === 'card') {
    type = raw.type;
  } else if (raw.type === 'shape') {
    // The unfinished 'shape' type was removed; keep the content as a card.
    type = 'card';
  } else {
    return null;
  }

  if (!isFiniteNumber(raw.x) || !isFiniteNumber(raw.y)) return null;

  const defaultWidth = type === 'sticky' ? NOTE_STICKY_SIZE : NOTE_CARD_WIDTH;
  const defaultHeight = type === 'sticky' ? NOTE_STICKY_SIZE : NOTE_CARD_HEIGHT;
  const width = isFiniteNumber(raw.width) && raw.width >= 40 ? raw.width : defaultWidth;
  const height = isFiniteNumber(raw.height) && raw.height >= 40 ? raw.height : defaultHeight;
  const text = typeof raw.text === 'string' ? raw.text : '';
  const color = isNonEmptyString(raw.color) ? raw.color : DEFAULT_NOTE_COLORS[type];

  return { id: raw.id, type, x: raw.x, y: raw.y, width, height, text, color };
}

export function normalizeNotes(raw: unknown): NotesData | null {
  if (!isRecord(raw) || !Array.isArray(raw.items)) return null;

  const items: NoteItem[] = [];
  const itemIds = new Set<string>();
  for (const candidate of raw.items) {
    const item = normalizeNoteItem(candidate);
    if (!item) continue;
    let id = item.id;
    if (itemIds.has(id)) id = createId(item.type);
    itemIds.add(id);
    items.push(id === item.id ? item : { ...item, id });
  }

  const connectors: NoteConnector[] = [];
  const connectorIds = new Set<string>();
  const linkedPairs = new Set<string>();
  if (Array.isArray(raw.connectors)) {
    for (const candidate of raw.connectors) {
      if (!isRecord(candidate)) continue;
      const { fromId, toId } = candidate;
      if (typeof fromId !== 'string' || typeof toId !== 'string') continue;
      if (fromId === toId || !itemIds.has(fromId) || !itemIds.has(toId)) continue;

      // One link per pair of notes, regardless of direction.
      const pairKey = [fromId, toId].sort().join('::');
      if (linkedPairs.has(pairKey)) continue;
      linkedPairs.add(pairKey);

      let id = isNonEmptyString(candidate.id) ? candidate.id : createId('conn');
      if (connectorIds.has(id)) id = createId('conn');
      connectorIds.add(id);

      const connector: NoteConnector = { id, fromId, toId };
      if (isNonEmptyString(candidate.color)) connector.color = candidate.color;
      connectors.push(connector);
    }
  }

  const title = isNonEmptyString(raw.title) ? raw.title.trim() : DEFAULT_NOTES_TITLE;
  return { title, items, connectors };
}

export function normalizeViewMode(raw: unknown): ViewMode {
  if (raw === 'notes' || raw === LEGACY_NOTES_VIEW_MODE) return 'notes';
  return 'mindmap';
}

// ---------------------------------------------------------------------------
// localStorage access (safe against SecurityError / quota errors)
// ---------------------------------------------------------------------------

function safeGetItem(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function backupCorrupt(raw: string): void {
  try {
    localStorage.setItem(`mindopen_corrupt_backup_${Date.now()}`, raw);
  } catch {
    // Nothing else we can do; the user still has the warning banner.
  }
}

export interface WorkspaceLoadResult {
  workspace: WorkspaceData;
  warning?: string;
}

function loadSection<T>(
  keys: readonly string[],
  normalize: (raw: unknown) => T | null,
  fallback: T,
  label: string,
  warnings: string[]
): T {
  for (const key of keys) {
    const raw = safeGetItem(key);
    if (raw === null) continue;
    try {
      const normalized = normalize(JSON.parse(raw));
      if (normalized) return normalized;
    } catch {
      // handled below
    }
    backupCorrupt(raw);
    warnings.push(
      `Saved ${label} data was unreadable. A backup was kept and the default ${label} was loaded.`
    );
    return fallback;
  }
  return fallback;
}

export function loadWorkspace(): WorkspaceLoadResult {
  const warnings: string[] = [];

  const map = loadSection(
    [STORAGE_KEYS.map, LEGACY_STORAGE_KEYS.map],
    normalizeMindMap,
    INITIAL_MIND_MAP,
    'mind map',
    warnings
  );
  const mapTitle = safeGetItem(STORAGE_KEYS.mapTitle) ?? DEFAULT_MAP_TITLE;
  const notes = loadSection(
    [STORAGE_KEYS.notes, LEGACY_STORAGE_KEYS.notes],
    normalizeNotes,
    INITIAL_NOTES_DATA,
    'mind notes',
    warnings
  );

  return {
    workspace: { map, mapTitle: mapTitle.trim() || DEFAULT_MAP_TITLE, notes },
    warning: warnings.length > 0 ? warnings.join(' ') : undefined,
  };
}

/** Persists the workspace. Returns an error message when storage is unavailable. */
export function saveWorkspace(workspace: WorkspaceData): string | null {
  try {
    localStorage.setItem(STORAGE_KEYS.map, JSON.stringify(workspace.map));
    localStorage.setItem(STORAGE_KEYS.mapTitle, workspace.mapTitle);
    localStorage.setItem(STORAGE_KEYS.notes, JSON.stringify(workspace.notes));
    // Migration is complete: old keys are no longer needed.
    localStorage.removeItem(LEGACY_STORAGE_KEYS.map);
    localStorage.removeItem(LEGACY_STORAGE_KEYS.notes);
    return null;
  } catch (error) {
    return error instanceof Error ? error.message : 'Unknown storage error';
  }
}

/** Removes all workspace data (current and legacy keys). Used by error recovery only. */
export function clearWorkspaceStorage(): void {
  try {
    (Object.values(STORAGE_KEYS) as string[]).forEach((key) => localStorage.removeItem(key));
    (Object.values(LEGACY_STORAGE_KEYS) as string[]).forEach((key) => localStorage.removeItem(key));
  } catch {
    // Storage unavailable: nothing to clear.
  }
}

export function loadViewMode(): ViewMode {
  return normalizeViewMode(safeGetItem(STORAGE_KEYS.viewMode));
}

export function saveViewMode(mode: ViewMode): void {
  try {
    localStorage.setItem(STORAGE_KEYS.viewMode, mode);
  } catch {
    // View mode is not critical; ignore storage failures.
  }
}

// ---------------------------------------------------------------------------
// Export / import
// ---------------------------------------------------------------------------

export interface ExportPayload {
  version: number;
  exportedAt: string;
  map: MindMapNode;
  mapTitle: string;
  notes: NotesData;
}

export function buildExportPayload(workspace: WorkspaceData): ExportPayload {
  return {
    version: DATA_VERSION,
    exportedAt: new Date().toISOString(),
    map: workspace.map,
    mapTitle: workspace.mapTitle,
    notes: workspace.notes,
  };
}

export type ImportResult = { ok: true; workspace: WorkspaceData } | { ok: false; error: string };

/**
 * Parses an uploaded JSON file. Accepts:
 *  - v2 files: { version: 2, map, mapTitle, notes }
 *  - v1 files: { mindmap, mapTitle, board }
 *  - legacy single mind map: { id, text, children }
 *  - legacy single notes board: { title?, items, connectors }
 * Single-view files are merged into the current workspace, replacing only that view.
 */
export function parseImport(text: string, current: WorkspaceData): ImportResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: 'That file is not valid JSON.' };
  }
  if (!isRecord(parsed)) {
    return { ok: false, error: 'Unrecognized JSON format.' };
  }

  // v2 format
  if ('map' in parsed || 'notes' in parsed) {
    const map = normalizeMindMap(parsed.map);
    const notes = normalizeNotes(parsed.notes);
    if (!map && !notes) {
      return { ok: false, error: 'The file does not contain a valid mind map or mind notes.' };
    }
    const workspace: WorkspaceData = {
      map: map ?? current.map,
      mapTitle: map
        ? isNonEmptyString(parsed.mapTitle)
          ? parsed.mapTitle.trim()
          : DEFAULT_MAP_TITLE
        : current.mapTitle,
      notes: notes ?? current.notes,
    };
    return { ok: true, workspace };
  }

  // v1 unified format
  if ('mindmap' in parsed && 'board' in parsed) {
    const map = normalizeMindMap(parsed.mindmap);
    const notes = normalizeNotes(parsed.board);
    if (!map || !notes) {
      return { ok: false, error: 'The file is missing a valid mind map or notes board.' };
    }
    const mapTitle = isNonEmptyString(parsed.mapTitle) ? parsed.mapTitle.trim() : DEFAULT_MAP_TITLE;
    return { ok: true, workspace: { map, mapTitle, notes } };
  }

  // Legacy single mind map
  if (typeof parsed.id === 'string' && Array.isArray(parsed.children)) {
    const map = normalizeMindMap(parsed);
    if (!map) return { ok: false, error: 'The mind map in that file is invalid.' };
    return { ok: true, workspace: { ...current, map } };
  }

  // Legacy single notes board
  if (Array.isArray(parsed.items)) {
    const notes = normalizeNotes(parsed);
    if (!notes) return { ok: false, error: 'The notes board in that file is invalid.' };
    return { ok: true, workspace: { ...current, notes } };
  }

  return { ok: false, error: 'Unrecognized JSON format.' };
}
