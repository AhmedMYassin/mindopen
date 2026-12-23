/** Shared, app-wide constants. Keep magic values here so every module agrees. */

export const APP_NAME = 'MindOpen';

/** Id of the mind map root node. */
export const ROOT_ID = 'root';

/** Current localStorage keys (v2). */
export const STORAGE_KEYS = {
  map: 'mindopen_map_data',
  mapTitle: 'mindopen_map_title',
  notes: 'mindopen_notes_data',
  viewMode: 'mindopen_view_mode',
} as const;

/** Keys written by pre-v2 versions of the app. Still read for migration. */
export const LEGACY_STORAGE_KEYS = {
  map: 'mindopen_data',
  notes: 'mindopen_board_data',
} as const;

/** Legacy view mode value that used to mean "Mind Notes". */
export const LEGACY_NOTES_VIEW_MODE = 'board';

export const DEFAULT_MAP_TITLE = 'My Mind Map';
export const DEFAULT_NOTES_TITLE = 'Untitled Notes';

/** Version written into exported JSON files. */
export const DATA_VERSION = 2;

export const MIN_ZOOM = 0.3;
export const MAX_ZOOM = 2.5;
export const ZOOM_BUTTON_STEP = 0.1;
export const WHEEL_ZOOM_IN = 1.08;
export const WHEEL_ZOOM_OUT = 0.92;

/** Mind map layout sizes (px, world coordinates). */
export const ROOT_WIDTH = 170;
export const ROOT_HEIGHT = 54;
export const NODE_WIDTH = 168;
export const NODE_HEIGHT = 44;
export const HORIZONTAL_GAP = 60;
export const VERTICAL_GAP = 24;
/** Max lines a node label may wrap to before it is clamped. */
export const NODE_MAX_LINES = 3;

/** Mind notes item sizing (px, world coordinates). */
export const NOTE_MIN_WIDTH = 100;
export const NOTE_MIN_HEIGHT = 70;
export const NOTE_STICKY_SIZE = 170;
export const NOTE_CARD_WIDTH = 240;
export const NOTE_CARD_HEIGHT = 130;

/** Undo/redo history depth for the workspace. */
export const HISTORY_LIMIT = 50;

/** Consecutive edits with the same coalesce key within this window merge into one undo step. */
export const HISTORY_COALESCE_MS = 800;

/** Debounce before writing to localStorage. */
export const PERSIST_DEBOUNCE_MS = 250;

export const DEFAULT_NOTE_COLORS: Record<'sticky' | 'card', string> = {
  sticky: '#fef08a',
  card: '#ffffff',
};

export const NOTE_COLOR_PALETTE = [
  { name: 'Yellow', value: '#fef08a' },
  { name: 'Peach', value: '#fed7aa' },
  { name: 'Green', value: '#bbf7d0' },
  { name: 'Blue', value: '#bae6fd' },
  { name: 'Purple', value: '#e9d5ff' },
  { name: 'Pink', value: '#fbcfe8' },
  { name: 'White', value: '#ffffff' },
] as const;

export const DEFAULT_CONNECTOR_COLOR = '#94a3b8';

export const CONNECTOR_COLOR_PALETTE = [
  { name: 'Slate', value: '#94a3b8' },
  { name: 'Indigo', value: '#6366f1' },
  { name: 'Rose', value: '#f43f5e' },
  { name: 'Amber', value: '#f59e0b' },
  { name: 'Emerald', value: '#10b981' },
  { name: 'Sky', value: '#0ea5e9' },
] as const;

export const SELECTED_CONNECTOR_COLOR = '#ef4444';
