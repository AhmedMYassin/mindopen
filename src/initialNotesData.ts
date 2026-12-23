import { NotesData } from './types';

export const INITIAL_NOTES_DATA: NotesData = {
  title: 'Mind Notes Demo',
  items: [
    {
      id: 'sticky-1',
      type: 'sticky',
      x: 150,
      y: 120,
      width: 170,
      height: 170,
      text: '💡 Brainstorming\nIdeas for next sprint',
      color: '#fef08a',
    },
    {
      id: 'sticky-2',
      type: 'sticky',
      x: 360,
      y: 120,
      width: 170,
      height: 170,
      text: '🚀 Launch Plan\nBeta testing with users',
      color: '#fed7aa',
    },
    {
      id: 'sticky-3',
      type: 'sticky',
      x: 570,
      y: 120,
      width: 170,
      height: 170,
      text: '🎨 UI & Themes\nSticky notes & canvas styling',
      color: '#bbf7d0',
    },
    {
      id: 'card-1',
      type: 'card',
      x: 240,
      y: 350,
      width: 260,
      height: 140,
      text: '📋 Architecture Design\n• Freeform canvas\n• Drag, connect and resize notes\n• Import & export as JSON',
      color: '#ffffff',
    },
  ],
  connectors: [
    {
      id: 'conn-1',
      fromId: 'sticky-1',
      toId: 'card-1',
      color: '#94a3b8',
    },
    {
      id: 'conn-2',
      fromId: 'sticky-2',
      toId: 'card-1',
      color: '#94a3b8',
    },
  ],
};
