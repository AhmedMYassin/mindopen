import { MindMapNode } from './types';
import { ROOT_ID } from './constants';

/** Starter mind map shown to new users. Both sides get two branches. */
export const INITIAL_MIND_MAP: MindMapNode = {
  id: ROOT_ID,
  text: 'Central Topic',
  children: [
    {
      id: 'branch-goals',
      text: 'Goals',
      side: 'right',
      color: 'emerald',
      children: [
        {
          id: 'branch-goals-1',
          text: 'Ship v1',
          side: 'right',
          color: 'emerald',
          children: [],
        },
        {
          id: 'branch-goals-2',
          text: 'Gather feedback',
          side: 'right',
          color: 'emerald',
          children: [],
        },
      ],
    },
    {
      id: 'branch-ideas',
      text: 'Ideas',
      side: 'right',
      color: 'blue',
      children: [
        {
          id: 'branch-ideas-1',
          text: 'New feature notes',
          side: 'right',
          color: 'blue',
          children: [],
        },
      ],
    },
    {
      id: 'branch-tasks',
      text: 'Tasks',
      side: 'left',
      color: 'orange',
      children: [
        {
          id: 'branch-tasks-1',
          text: 'Design review',
          side: 'left',
          color: 'orange',
          children: [],
        },
        {
          id: 'branch-tasks-2',
          text: 'Write tests',
          side: 'left',
          color: 'orange',
          children: [],
        },
      ],
    },
    {
      id: 'branch-risks',
      text: 'Risks',
      side: 'left',
      color: 'purple',
      children: [],
    },
  ],
};
