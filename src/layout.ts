import { MindMapNode } from './types';
import {
  HORIZONTAL_GAP,
  NODE_HEIGHT,
  NODE_MAX_LINES,
  NODE_WIDTH,
  ROOT_HEIGHT,
  ROOT_WIDTH,
  VERTICAL_GAP,
} from './constants';

export interface LayoutOptions {
  horizontalGap: number;
  verticalGap: number;
  nodeWidth: number;
  nodeHeight: number;
  rootWidth: number;
  rootHeight: number;
  maxLines: number;
}

export const DEFAULT_LAYOUT_OPTIONS: LayoutOptions = {
  horizontalGap: HORIZONTAL_GAP,
  verticalGap: VERTICAL_GAP,
  nodeWidth: NODE_WIDTH,
  nodeHeight: NODE_HEIGHT,
  rootWidth: ROOT_WIDTH,
  rootHeight: ROOT_HEIGHT,
  maxLines: NODE_MAX_LINES,
};

const NODE_PADDING_X = 32;
const NODE_PADDING_Y = 20;
const NODE_LINE_HEIGHT = 20;
/** Average glyph width at the node font sizes; good enough for height estimation. */
const AVG_CHAR_WIDTH = 7.6;

/** Number of visual lines the label will occupy, clamped to the max lines. */
export function estimateLineCount(text: string, width: number, maxLines: number): number {
  const usableWidth = Math.max(AVG_CHAR_WIDTH, width - NODE_PADDING_X);
  const charsPerLine = Math.max(1, Math.floor(usableWidth / AVG_CHAR_WIDTH));
  let lines = 0;
  for (const paragraph of text.split('\n')) {
    lines += Math.max(1, Math.ceil(paragraph.length / charsPerLine));
  }
  return Math.min(Math.max(lines, 1), Math.max(1, maxLines));
}

/** Height of a node box, growing with wrapped text up to `maxLines`. */
export function getNodeHeight(
  text: string,
  width: number,
  baseHeight: number,
  options: LayoutOptions
): number {
  const lines = estimateLineCount(text, width, options.maxLines);
  return Math.max(baseHeight, lines * NODE_LINE_HEIGHT + NODE_PADDING_Y);
}

/** Total vertical space a single branch (node + its descendants) needs. */
export function subtreeHeight(node: MindMapNode, options: LayoutOptions): number {
  const ownHeight = getNodeHeight(node.text, options.nodeWidth, options.nodeHeight, options);
  if (node.children.length === 0) return ownHeight;

  const childrenHeight = node.children.reduce(
    (sum, child) => sum + subtreeHeight(child, options),
    0
  );
  const totalChildren = childrenHeight + (node.children.length - 1) * options.verticalGap;
  return Math.max(ownHeight, totalChildren);
}

/** Vertical space a whole side cluster (list of root children) needs. */
export function clusterHeight(
  children: MindMapNode[],
  options: LayoutOptions = DEFAULT_LAYOUT_OPTIONS
): number {
  if (children.length === 0) return 0;
  const total = children.reduce((sum, child) => sum + subtreeHeight(child, options), 0);
  return total + (children.length - 1) * options.verticalGap;
}

/**
 * Calculates layout positions for a two-way radial mind map.
 * Root node is placed at (0, 0).
 * Children with side='left' expand leftwards (negative X).
 * Children with side!=='left' (default 'right') expand rightwards (positive X).
 */
export function computeMindMapLayout(
  root: MindMapNode,
  options: LayoutOptions = DEFAULT_LAYOUT_OPTIONS
): MindMapNode {
  const rootNode: MindMapNode =
    typeof structuredClone === 'function'
      ? structuredClone(root)
      : (JSON.parse(JSON.stringify(root)) as MindMapNode);

  const rootHeight = getNodeHeight(rootNode.text, options.rootWidth, options.rootHeight, options);
  rootNode.x = 0;
  rootNode.y = 0;
  rootNode.width = options.rootWidth;
  rootNode.height = rootHeight;

  const leftChildren = rootNode.children.filter((child) => child.side === 'left');
  const rightChildren = rootNode.children.filter((child) => child.side !== 'left');

  layoutSide(rootNode, rightChildren, 1, options);
  layoutSide(rootNode, leftChildren, -1, options);

  return rootNode;
}

function layoutSide(
  rootNode: MindMapNode,
  children: MindMapNode[],
  direction: 1 | -1,
  options: LayoutOptions
) {
  if (children.length === 0) return;

  const heights = children.map((child) => subtreeHeight(child, options));
  const totalHeight =
    heights.reduce((sum, height) => sum + height, 0) + (children.length - 1) * options.verticalGap;

  let currentY = -totalHeight / 2;
  const rootHalfWidth = (rootNode.width ?? options.rootWidth) / 2;
  const childCenterX = direction * (rootHalfWidth + options.horizontalGap + options.nodeWidth / 2);

  children.forEach((child, index) => {
    const height = heights[index];
    placeNode(child, childCenterX, currentY + height / 2, direction, options);
    currentY += height + options.verticalGap;
  });
}

function placeNode(
  node: MindMapNode,
  centerX: number,
  centerY: number,
  direction: 1 | -1,
  options: LayoutOptions
) {
  const height = getNodeHeight(node.text, options.nodeWidth, options.nodeHeight, options);
  node.width = options.nodeWidth;
  node.height = height;
  node.x = centerX;
  node.y = centerY;

  if (node.children.length === 0) return;

  const heights = node.children.map((child) => subtreeHeight(child, options));
  const totalHeight =
    heights.reduce((sum, childHeight) => sum + childHeight, 0) +
    (node.children.length - 1) * options.verticalGap;

  let currentY = centerY - totalHeight / 2;
  const parentEdgeX = centerX + direction * (options.nodeWidth / 2);
  const childCenterX = parentEdgeX + direction * (options.horizontalGap + options.nodeWidth / 2);

  node.children.forEach((child, index) => {
    const childHeight = heights[index];
    placeNode(child, childCenterX, currentY + childHeight / 2, direction, options);
    currentY += childHeight + options.verticalGap;
  });
}

/** Bounding box around every laid-out node (world coordinates). */
export function getMindMapBounds(node: MindMapNode): {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
} {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  const visit = (current: MindMapNode) => {
    const x = current.x ?? 0;
    const y = current.y ?? 0;
    const halfWidth = (current.width ?? NODE_WIDTH) / 2;
    const halfHeight = (current.height ?? NODE_HEIGHT) / 2;
    minX = Math.min(minX, x - halfWidth);
    minY = Math.min(minY, y - halfHeight);
    maxX = Math.max(maxX, x + halfWidth);
    maxY = Math.max(maxY, y + halfHeight);
    current.children.forEach(visit);
  };
  visit(node);

  if (!Number.isFinite(minX)) {
    return { minX: 0, minY: 0, maxX: 0, maxY: 0 };
  }
  return { minX, minY, maxX, maxY };
}
