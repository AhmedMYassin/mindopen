import { BoardData } from './types';

export const INITIAL_BOARD_DATA: BoardData = {
  title: 'Sprint Planning & Ideas',
  items: [
    {
      id: 'sticky-1',
      type: 'sticky',
      x: 150,
      y: 120,
      width: 170,
      height: 170,
      text: '💡 Brainstorming\nIdeas for next sprint',
      color: '#fef08a', // classic yellow sticky
    },
    {
      id: 'sticky-2',
      type: 'sticky',
      x: 360,
      y: 120,
      width: 170,
      height: 170,
      text: '🚀 Launch Plan\nBeta testing with users',
      color: '#fed7aa', // orange/peach sticky
    },
    {
      id: 'sticky-3',
      type: 'sticky',
      x: 570,
      y: 120,
      width: 170,
      height: 170,
      text: '🎨 UI & Themes\nMiro-like sticky notes & canvas',
      color: '#bbf7d0', // green sticky
    },
    {
      id: 'card-1',
      type: 'card',
      x: 240,
      y: 350,
      width: 260,
      height: 140,
      text: '📋 Architecture Design\n• Real-time canvas\n• Freeform positioning\n• MindMap & Board synchronization',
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
