export interface MindMapNode {
  id: string;
  text: string;
  /** Branch side relative to the root: 'left' or 'right' (defaults to right). */
  side?: 'left' | 'right';
  /** Branch theme colour key, see BRANCH_COLORS. */
  color?: string;
  children: MindMapNode[];

  // Computed layout attributes (filled by computeMindMapLayout)
  x?: number;
  y?: number;
  width?: number;
  height?: number;
}

export interface BranchColor {
  name: string;
  lineColor: string;
}

export const BRANCH_COLORS: Record<string, BranchColor> = {
  emerald: { name: 'Emerald', lineColor: '#10b981' },
  blue: { name: 'Blue', lineColor: '#0ea5e9' },
  orange: { name: 'Orange', lineColor: '#f97316' },
  purple: { name: 'Purple', lineColor: '#a855f7' },
  pink: { name: 'Pink', lineColor: '#ec4899' },
  teal: { name: 'Teal', lineColor: '#14b8a6' },
};

/** Mind Notes item types. */
export type NoteItemType = 'sticky' | 'card';

export interface NoteItem {
  id: string;
  type: NoteItemType;
  x: number;
  y: number;
  width: number;
  height: number;
  text: string;
  color: string;
}

export interface NoteConnector {
  id: string;
  fromId: string;
  toId: string;
  color?: string;
}

export interface NotesData {
  title: string;
  items: NoteItem[];
  connectors: NoteConnector[];
}

export type ViewMode = 'mindmap' | 'notes';

/** Everything that is saved, exported and tracked by undo/redo. */
export interface WorkspaceData {
  map: MindMapNode;
  mapTitle: string;
  notes: NotesData;
}

export interface Point {
  x: number;
  y: number;
}

export interface Viewport {
  x: number;
  y: number;
  zoom: number;
}

export interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}
