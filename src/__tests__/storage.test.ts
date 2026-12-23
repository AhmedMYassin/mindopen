import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MindMapNode, NotesData, WorkspaceData } from '../types';
import {
  DATA_VERSION,
  DEFAULT_MAP_TITLE,
  DEFAULT_NOTES_TITLE,
  LEGACY_STORAGE_KEYS,
  STORAGE_KEYS,
} from '../constants';
import { INITIAL_MIND_MAP } from '../initialData';
import { INITIAL_NOTES_DATA } from '../initialNotesData';
import {
  buildExportPayload,
  clearWorkspaceStorage,
  loadViewMode,
  loadWorkspace,
  normalizeMindMap,
  normalizeNoteItem,
  normalizeNotes,
  parseImport,
  saveViewMode,
  saveWorkspace,
} from '../storage';

const simpleWorkspace = (): WorkspaceData => ({
  map: {
    id: 'root',
    text: 'Root',
    children: [{ id: 'a', text: 'A', side: 'right', color: 'blue', children: [] }],
  },
  mapTitle: 'My Map',
  notes: {
    title: 'My Notes',
    items: [
      {
        id: 'n1',
        type: 'sticky',
        x: 10,
        y: 20,
        width: 170,
        height: 170,
        text: 'Hello',
        color: '#fef08a',
      },
    ],
    connectors: [],
  },
});

beforeEach(() => {
  localStorage.clear();
});

describe('normalisation', () => {
  it('rejects non-node values', () => {
    expect(normalizeMindMap(null)).toBeNull();
    expect(normalizeMindMap({ id: '', text: 'x', children: [] })).toBeNull();
    expect(normalizeMindMap({ id: 'a', text: 42, children: [] })).toBeNull();
  });

  it('normalises a mind map, forcing the root id and dropping unusable children', () => {
    const raw = {
      id: 'legacy-root',
      text: 'Root',
      side: 'left',
      color: 'not-a-color',
      children: [
        { id: 'ok', text: 'OK', color: 'emerald', children: [] },
        { id: 'bad' },
        'garbage',
        { id: 'ok', text: 'Duplicate', children: [] },
      ],
    };
    const normalized = normalizeMindMap(raw)!;
    expect(normalized.id).toBe('root');
    expect(normalized.color).toBeUndefined();
    expect(normalized.side).toBeUndefined(); // side is only meaningful for children
    expect(normalized.children.map((c) => c.id)).toEqual(['ok']);
    expect(normalized.children[0].color).toBe('emerald');
  });

  it('coerces removed shape items to cards and keeps their content', () => {
    const item = normalizeNoteItem({
      id: 'shape-1',
      type: 'shape',
      shapeType: 'circle',
      x: 5,
      y: 6,
      width: 120,
      height: 90,
      text: 'Old shape',
      color: '#e0e7ff',
    });
    expect(item).toEqual({
      id: 'shape-1',
      type: 'card',
      x: 5,
      y: 6,
      width: 120,
      height: 90,
      text: 'Old shape',
      color: '#e0e7ff',
    });
  });

  it('fills missing note fields with sensible defaults', () => {
    const item = normalizeNoteItem({ id: 'n1', type: 'sticky', x: 1, y: 2 });
    expect(item).not.toBeNull();
    expect(item!.width).toBeGreaterThan(0);
    expect(item!.text).toBe('');
    expect(item!.color).toBe('#fef08a');
  });

  it('sanitises notes: invalid items, dangling/duplicate/self connectors, title', () => {
    const raw = {
      title: '  Board  ',
      items: [
        { id: 'a', type: 'sticky', x: 0, y: 0, text: 'A' },
        { id: 'b', type: 'card', x: 10, y: 10, text: 'B' },
        { id: 'a', type: 'sticky', x: 20, y: 20, text: 'Duplicate id' },
        { id: 'broken', type: 'sticky', x: 'nope', y: 0 },
        { id: 'unknown', type: 'triangle', x: 0, y: 0 },
      ],
      connectors: [
        { id: 'c1', fromId: 'a', toId: 'b' },
        { id: 'c2', fromId: 'a', toId: 'b' },
        { id: 'c3', fromId: 'b', toId: 'a' },
        { id: 'c4', fromId: 'a', toId: 'a' },
        { id: 'c5', fromId: 'a', toId: 'missing' },
      ],
    };
    const notes = normalizeNotes(raw)!;
    expect(notes.title).toBe('Board');
    expect(notes.items).toHaveLength(3);
    expect(new Set(notes.items.map((item) => item.id)).size).toBe(3);
    expect(notes.connectors).toHaveLength(1);
    expect(notes.connectors[0]).toMatchObject({ fromId: 'a', toId: 'b' });
  });

  it('falls back to Untitled Notes when the title is empty', () => {
    expect(normalizeNotes({ title: '   ', items: [] })!.title).toBe(DEFAULT_NOTES_TITLE);
    expect(normalizeNotes({ items: [] })!.title).toBe(DEFAULT_NOTES_TITLE);
    expect(normalizeNotes({ title: 12 })).toBeNull();
  });
});

describe('load / save workspace', () => {
  it('returns starter data with no warning when storage is empty', () => {
    const { workspace, warning } = loadWorkspace();
    expect(warning).toBeUndefined();
    expect(workspace.map).toEqual(INITIAL_MIND_MAP);
    expect(workspace.mapTitle).toBe(DEFAULT_MAP_TITLE);
    expect(workspace.notes).toEqual(INITIAL_NOTES_DATA);
  });

  it('migrates legacy v1 keys and shapes items', () => {
    localStorage.setItem(LEGACY_STORAGE_KEYS.map, JSON.stringify(simpleWorkspace().map));
    localStorage.setItem(
      LEGACY_STORAGE_KEYS.notes,
      JSON.stringify({
        title: 'Legacy Board',
        items: [{ id: 's1', type: 'shape', x: 1, y: 2, text: 'Legacy shape' }],
        connectors: [],
      })
    );
    localStorage.setItem(STORAGE_KEYS.mapTitle, 'Legacy Title');

    const { workspace, warning } = loadWorkspace();
    expect(warning).toBeUndefined();
    expect(workspace.map.children[0].id).toBe('a');
    expect(workspace.mapTitle).toBe('Legacy Title');
    expect(workspace.notes.title).toBe('Legacy Board');
    expect(workspace.notes.items[0].type).toBe('card');
    expect(workspace.notes.items[0].text).toBe('Legacy shape');
  });

  it('prefers the new keys over legacy keys', () => {
    localStorage.setItem(LEGACY_STORAGE_KEYS.map, JSON.stringify(simpleWorkspace().map));
    localStorage.setItem(
      STORAGE_KEYS.map,
      JSON.stringify({
        id: 'root',
        text: 'New Root',
        children: [],
      } satisfies MindMapNode)
    );
    expect(loadWorkspace().workspace.map.text).toBe('New Root');
  });

  it('recovers from corrupt saved data, keeps a backup and reports a warning', () => {
    localStorage.setItem(STORAGE_KEYS.map, '{not valid json');
    const { workspace, warning } = loadWorkspace();
    expect(workspace.map).toEqual(INITIAL_MIND_MAP);
    expect(warning).toMatch(/mind map/i);
    const backupKeys = Object.keys(localStorage).filter((key) =>
      key.startsWith('mindopen_corrupt_backup_')
    );
    expect(backupKeys).toHaveLength(1);
    expect(localStorage.getItem(backupKeys[0])).toBe('{not valid json');
  });

  it('falls back when the saved data has a valid shape but is unusable', () => {
    localStorage.setItem(STORAGE_KEYS.notes, JSON.stringify({ items: 'nope' }));
    const { workspace, warning } = loadWorkspace();
    expect(workspace.notes).toEqual(INITIAL_NOTES_DATA);
    expect(warning).toMatch(/notes/i);
  });

  it('saves under the new keys and removes migrated legacy keys', () => {
    localStorage.setItem(LEGACY_STORAGE_KEYS.map, '{"old":true}');
    localStorage.setItem(LEGACY_STORAGE_KEYS.notes, '{"old":true}');
    const workspace = simpleWorkspace();

    expect(saveWorkspace(workspace)).toBeNull();
    expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.map)!).text).toBe('Root');
    expect(localStorage.getItem(STORAGE_KEYS.mapTitle)).toBe('My Map');
    expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.notes)!).title).toBe('My Notes');
    expect(localStorage.getItem(LEGACY_STORAGE_KEYS.map)).toBeNull();
    expect(localStorage.getItem(LEGACY_STORAGE_KEYS.notes)).toBeNull();
    expect(loadWorkspace().workspace).toEqual(workspace);
  });

  it('reports an error instead of throwing when storage rejects writes', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    expect(saveWorkspace(simpleWorkspace())).toMatch(/QuotaExceededError/);
  });

  it('maps legacy view mode "board" to "notes" and defaults to mindmap', () => {
    expect(loadViewMode()).toBe('mindmap');
    localStorage.setItem(STORAGE_KEYS.viewMode, 'board');
    expect(loadViewMode()).toBe('notes');
    saveViewMode('notes');
    expect(localStorage.getItem(STORAGE_KEYS.viewMode)).toBe('notes');
    localStorage.setItem(STORAGE_KEYS.viewMode, 'something-else');
    expect(loadViewMode()).toBe('mindmap');
  });

  it('clears both current and legacy keys', () => {
    localStorage.setItem(STORAGE_KEYS.map, '{}');
    localStorage.setItem(LEGACY_STORAGE_KEYS.notes, '{}');
    clearWorkspaceStorage();
    expect(localStorage.length).toBe(0);
  });
});

describe('export / import', () => {
  it('builds a v2 export payload', () => {
    const workspace = simpleWorkspace();
    const payload = buildExportPayload(workspace);
    expect(payload.version).toBe(DATA_VERSION);
    expect(payload.version).toBe(2);
    expect(payload.map).toEqual(workspace.map);
    expect(payload.mapTitle).toBe('My Map');
    expect(payload.notes).toEqual(workspace.notes);
    expect(typeof payload.exportedAt).toBe('string');
  });

  it('round-trips a v2 export', () => {
    const workspace = simpleWorkspace();
    const text = JSON.stringify(buildExportPayload(workspace));
    const result = parseImport(text, workspace);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.workspace).toEqual(workspace);
  });

  it('reads a v1 unified export ({ mindmap, mapTitle, board })', () => {
    const current = simpleWorkspace();
    const v1 = {
      version: 1,
      mindmap: {
        id: 'legacy',
        text: 'V1 Root',
        children: [{ id: 'x', text: 'X', children: [] }],
      },
      mapTitle: 'V1 Title',
      board: {
        title: 'V1 Board',
        items: [{ id: 's', type: 'shape', x: 0, y: 0, text: 'Shape' }],
        connectors: [],
      },
    };
    const result = parseImport(JSON.stringify(v1), current);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.workspace.map.id).toBe('root');
    expect(result.workspace.map.text).toBe('V1 Root');
    expect(result.workspace.mapTitle).toBe('V1 Title');
    expect(result.workspace.notes.title).toBe('V1 Board');
    expect(result.workspace.notes.items[0].type).toBe('card');
  });

  it('merges a legacy single mind map without touching notes', () => {
    const current: WorkspaceData = {
      ...simpleWorkspace(),
      notes: { ...simpleWorkspace().notes } as NotesData,
    };
    const legacyMap = { id: 'root', text: 'Imported Map', children: [] };
    const result = parseImport(JSON.stringify(legacyMap), current);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.workspace.map.text).toBe('Imported Map');
    expect(result.workspace.notes).toBe(current.notes);
    expect(result.workspace.mapTitle).toBe(current.mapTitle);
  });

  it('merges a legacy single notes board without touching the map', () => {
    const current = simpleWorkspace();
    const legacyBoard = {
      title: 'Imported Notes',
      items: [{ id: 'n', type: 'card', x: 0, y: 0, text: 'Imported', color: '#fff' }],
      connectors: [],
    };
    const result = parseImport(JSON.stringify(legacyBoard), current);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.workspace.notes.title).toBe('Imported Notes');
    expect(result.workspace.map).toBe(current.map);
  });

  it('fills missing fields in partial v2 files from the current workspace', () => {
    const current = simpleWorkspace();
    const result = parseImport(
      JSON.stringify({ version: 2, notes: { title: 'Only Notes', items: [] } }),
      current
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.workspace.notes.title).toBe('Only Notes');
    expect(result.workspace.map).toBe(current.map);
  });

  it('rejects invalid JSON and unrecognised shapes with a readable error', () => {
    const current = simpleWorkspace();
    const badJson = parseImport('{oops', current);
    expect(badJson.ok).toBe(false);
    if (!badJson.ok) expect(badJson.error).toMatch(/valid JSON/i);

    const unknown = parseImport(JSON.stringify({ hello: 'world' }), current);
    expect(unknown.ok).toBe(false);

    const emptyMap = parseImport(JSON.stringify({ version: 2 }), current);
    expect(emptyMap.ok).toBe(false);
  });
});
