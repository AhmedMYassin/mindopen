import { MindMapNode } from './types';

export interface LayoutOptions {
  horizontalGap: number;
  verticalGap: number;
  nodeWidth: number;
  nodeHeight: number;
}

const DEFAULT_OPTIONS: LayoutOptions = {
  horizontalGap: 60,
  verticalGap: 24,
  nodeWidth: 140,
  nodeHeight: 44,
};

interface SubtreeMetrics {
  totalHeight: number;
}

/**
 * Calculates layout positions for a two-way radial mind map.
 * Root node is placed at (0, 0).
 * Children with side='left' expand leftwards (negative X).
 * Children with side='right' expand rightwards (positive X).
 */
export function computeMindMapLayout(
  root: MindMapNode,
  options: LayoutOptions = DEFAULT_OPTIONS
): MindMapNode {
  const rootNode: MindMapNode = JSON.parse(JSON.stringify(root));
  rootNode.x = 0;
  rootNode.y = 0;
  rootNode.width = 170;
  rootNode.height = 54;

  const leftChildren = rootNode.children.filter((c) => c.side === 'left');
  const rightChildren = rootNode.children.filter((c) => c.side !== 'left'); // default right

  // Compute heights & positions for right subtrees
  layoutSubtrees(rightChildren, 1, options);
  // Compute heights & positions for left subtrees
  layoutSubtrees(leftChildren, -1, options);

  return rootNode;
}

function layoutSubtrees(
  subtrees: MindMapNode[],
  direction: 1 | -1,
  options: LayoutOptions
) {
  if (subtrees.length === 0) return;

  // First pass: measure required vertical space for each subtree recursively
  const metrics = subtrees.map((node) => measureSubtree(node, options));
  const totalClusterHeight = metrics.reduce((sum, m) => sum + m.totalHeight, 0) +
    Math.max(0, subtrees.length - 1) * options.verticalGap;

  let currentY = -totalClusterHeight / 2;
  const startX = direction * (options.nodeWidth / 2 + options.horizontalGap + 85); // 85 is half root width

  subtrees.forEach((child, idx) => {
    const subtreeHeight = metrics[idx].totalHeight;
    const nodeY = currentY + subtreeHeight / 2;
    child.width = options.nodeWidth;
    child.height = options.nodeHeight;
    child.x = startX + (direction === 1 ? child.width / 2 : -child.width / 2);
    child.y = nodeY;

    // Recursively position its child nodes
    positionChildren(child, direction, options);

    currentY += subtreeHeight + options.verticalGap;
  });
}

function measureSubtree(node: MindMapNode, options: LayoutOptions): SubtreeMetrics {
  node.width = options.nodeWidth;
  node.height = options.nodeHeight;

  if (!node.children || node.children.length === 0) {
    return { totalHeight: options.nodeHeight };
  }

  const childMetrics = node.children.map((child) => measureSubtree(child, options));
  const totalChildrenHeight =
    childMetrics.reduce((sum, m) => sum + m.totalHeight, 0) +
    (node.children.length - 1) * options.verticalGap;

  return {
    totalHeight: Math.max(options.nodeHeight, totalChildrenHeight),
  };
}

function positionChildren(
  parent: MindMapNode,
  direction: 1 | -1,
  options: LayoutOptions
) {
  if (!parent.children || parent.children.length === 0) return;

  const childMetrics = parent.children.map((child) => measureSubtree(child, options));
  const totalHeight =
    childMetrics.reduce((sum, m) => sum + m.totalHeight, 0) +
    (parent.children.length - 1) * options.verticalGap;

  let currentY = (parent.y ?? 0) - totalHeight / 2;
  const parentEdgeX = (parent.x ?? 0) + direction * ((parent.width ?? options.nodeWidth) / 2);
  const childX = parentEdgeX + direction * (options.horizontalGap + options.nodeWidth / 2);

  parent.children.forEach((child, idx) => {
    const childHeight = childMetrics[idx].totalHeight;
    child.width = options.nodeWidth;
    child.height = options.nodeHeight;
    child.x = childX;
    child.y = currentY + childHeight / 2;

    positionChildren(child, direction, options);

    currentY += childHeight + options.verticalGap;
  });
}
