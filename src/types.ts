export interface MindMapNode {
  id: string;
  text: string;
  parentId: string | null;
  side?: 'left' | 'right'; // used for branches splitting off root
  color?: string; // branch theme color
  children: MindMapNode[];

  // Computed layout attributes
  x?: number;
  y?: number;
  width?: number;
  height?: number;
}

export interface BranchColor {
  name: string;
  badgeBg: string;
  badgeText: string;
  nodeBorder: string;
  lineColor: string;
  headerBg: string;
}

// Board item types for Miro-like board view
export type BoardItemType = 'sticky' | 'card' | 'shape';

export interface BoardItem {
  id: string;
  type: BoardItemType;
  x: number;
  y: number;
  width: number;
  height: number;
  text: string;
  color: string; // background color key or hex
  shapeType?: 'rectangle' | 'circle' | 'rounded'; // if type === 'shape'
}

export interface BoardConnector {
  id: string;
  fromId: string;
  toId: string;
  color?: string;
}

export interface BoardData {
  title?: string;
  items: BoardItem[];
  connectors: BoardConnector[];
}

export type ViewMode = 'mindmap' | 'board';


export const BRANCH_COLORS: Record<string, BranchColor> = {
  emerald: {
    name: 'Emerald',
    badgeBg: 'bg-emerald-500',
    badgeText: 'text-white',
    nodeBorder: 'border-emerald-300',
    lineColor: '#10b981',
    headerBg: '#059669',
  },
  blue: {
    name: 'Blue',
    badgeBg: 'bg-sky-500',
    badgeText: 'text-white',
    nodeBorder: 'border-sky-300',
    lineColor: '#0ea5e9',
    headerBg: '#0284c7',
  },
  orange: {
    name: 'Orange',
    badgeBg: 'bg-orange-500',
    badgeText: 'text-white',
    nodeBorder: 'border-orange-300',
    lineColor: '#f97316',
    headerBg: '#ea580c',
  },
  purple: {
    name: 'Purple',
    badgeBg: 'bg-purple-500',
    badgeText: 'text-white',
    nodeBorder: 'border-purple-300',
    lineColor: '#a855f7',
    headerBg: '#9333ea',
  },
  pink: {
    name: 'Pink',
    badgeBg: 'bg-pink-500',
    badgeText: 'text-white',
    nodeBorder: 'border-pink-300',
    lineColor: '#ec4899',
    headerBg: '#db2777',
  },
  teal: {
    name: 'Teal',
    badgeBg: 'bg-teal-500',
    badgeText: 'text-white',
    nodeBorder: 'border-teal-300',
    lineColor: '#14b8a6',
    headerBg: '#0d9488',
  },
};
