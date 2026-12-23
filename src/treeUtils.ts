import { MindMapNode } from './types';
import { ROOT_ID } from './constants';

export function findNode(node: MindMapNode, id: string): MindMapNode | null {
  if (node.id === id) return node;
  for (const child of node.children) {
    const found = findNode(child, id);
    if (found) return found;
  }
  return null;
}

export function findParent(node: MindMapNode, id: string): MindMapNode | null {
  for (const child of node.children) {
    if (child.id === id) return node;
    const found = findParent(child, id);
    if (found) return found;
  }
  return null;
}

/**
 * Returns a new tree where every node has been passed through `fn`.
 * Children are transformed first, then the parent. Untouched branches keep
 * their identity, which keeps React re-renders and history diffs cheap.
 */
export function mapTree(node: MindMapNode, fn: (node: MindMapNode) => MindMapNode): MindMapNode {
  const children = node.children.map((child) => mapTree(child, fn));
  const next = fn({ ...node, children });
  return next;
}

/** Pre-order depth-first flattening, handy for rendering. */
export function flattenTree(node: MindMapNode): MindMapNode[] {
  const result: MindMapNode[] = [];
  const visit = (current: MindMapNode) => {
    result.push(current);
    current.children.forEach(visit);
  };
  visit(node);
  return result;
}

/** Removes the subtree with the given id. The root is never removed. */
export function removeNode(node: MindMapNode, id: string): MindMapNode {
  if (node.id === id) return node;
  const children = node.children
    .filter((child) => child.id !== id)
    .map((child) => removeNode(child, id));
  if (
    children.length === node.children.length &&
    children.every((child, index) => child === node.children[index])
  ) {
    return node;
  }
  return { ...node, children };
}

/**
 * Guarantees the root id is ROOT_ID and that all descendant ids are unique.
 * Duplicate descendants (possible in hand-edited/imported files) get fresh ids.
 */
export function ensureUniqueIds(
  root: MindMapNode,
  generateId: (prefix: string) => string
): MindMapNode {
  const seen = new Set<string>([ROOT_ID]);

  const visit = (node: MindMapNode, isRoot: boolean): MindMapNode => {
    let id = node.id;
    if (isRoot) {
      id = ROOT_ID;
    } else if (!id || seen.has(id)) {
      id = generateId('node');
      while (seen.has(id)) id = generateId('node');
    }
    seen.add(id);

    const children = node.children.map((child) => visit(child, false));
    if (id === node.id && children.every((child, index) => child === node.children[index])) {
      return node;
    }
    return { ...node, id, children };
  };

  return visit(root, true);
}

/** Replaces the node with the given id via an updater. Returns the same root if not found. */
export function updateNode(
  root: MindMapNode,
  id: string,
  updater: (node: MindMapNode) => MindMapNode
): MindMapNode {
  if (root.id === id) return updater(root);
  let changed = false;
  const children = root.children.map((child) => {
    const next = updateNode(child, id, updater);
    if (next !== child) changed = true;
    return next;
  });
  return changed ? { ...root, children } : root;
}

/** Appends a node to the children of `parentId`. Returns the same root if not found. */
export function appendChild(root: MindMapNode, parentId: string, child: MindMapNode): MindMapNode {
  return updateNode(root, parentId, (parent) => ({
    ...parent,
    children: [...parent.children, child],
  }));
}
