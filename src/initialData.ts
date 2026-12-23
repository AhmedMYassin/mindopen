import { MindMapNode } from './types';
import { ROOT_ID } from './constants';

/** Default mind map for new users: just the central topic, ready to grow. */
export const INITIAL_MIND_MAP: MindMapNode = {
  id: ROOT_ID,
  text: 'Central Topic',
  children: [],
};
