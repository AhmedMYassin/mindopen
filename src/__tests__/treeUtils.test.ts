import { describe, expect, it } from 'vitest';
import { MindMapNode } from '../types';
import {
  appendChild,
  ensureUniqueIds,
  findNode,
  findParent,
  flattenTree,
  mapTree,
  removeNode,
  updateNode,
} from '../treeUtils';
import { createId } from '../utils/id';

function sample(): MindMapNode {
  return {
    id: 'root',
    text: 'Root',
    children: [
      {
        id: 'a',
        text: 'A',
        children: [{ id: 'a1', text: 'A1', children: [] }],
      },
      {
        id: 'b',
        text: 'B',
        children: [
          { id: 'b1', text: 'B1', children: [] },
          { id: 'b2', text: 'B2', children: [] },
        ],
      },
    ],
  };
}

describe('tree helpers', () => {
  it('findNode locates nested nodes and returns null when missing', () => {
    const tree = sample();
    expect(findNode(tree, 'root')).toBe(tree);
    expect(findNode(tree, 'a1')?.text).toBe('A1');
    expect(findNode(tree, 'nope')).toBeNull();
  });

  it('findParent returns the direct parent', () => {
    const tree = sample();
    expect(findParent(tree, 'a1')?.id).toBe('a');
    expect(findParent(tree, 'b2')?.id).toBe('b');
    expect(findParent(tree, 'root')).toBeNull();
    expect(findParent(tree, 'missing')).toBeNull();
  });

  it('mapTree transforms every node without mutating the input', () => {
    const tree = sample();
    const snapshot = JSON.stringify(tree);
    const mapped = mapTree(tree, (node) => ({ ...node, text: node.text.toUpperCase() }));
    expect(flattenTree(mapped).map((node) => node.text)).toEqual([
      'ROOT',
      'A',
      'A1',
      'B',
      'B1',
      'B2',
    ]);
    expect(JSON.stringify(tree)).toBe(snapshot);
  });

  it('flattenTree returns nodes in pre-order', () => {
    expect(flattenTree(sample()).map((node) => node.id)).toEqual([
      'root',
      'a',
      'a1',
      'b',
      'b1',
      'b2',
    ]);
  });

  it('removeNode removes a subtree, keeps untouched branches, and never removes the root', () => {
    const tree = sample();
    const withoutA = removeNode(tree, 'a');
    expect(flattenTree(withoutA).map((node) => node.id)).toEqual(['root', 'b', 'b1', 'b2']);
    // Untouched branch keeps referential identity.
    expect(withoutA.children[0]).toBe(tree.children[1]);
    expect(removeNode(tree, 'root')).toBe(tree);
    expect(removeNode(tree, 'missing').children[0]).toBe(tree.children[0]);
  });

  it('updateNode returns the same root when nothing matched', () => {
    const tree = sample();
    expect(updateNode(tree, 'missing', (node) => ({ ...node, text: 'x' }))).toBe(tree);
    const updated = updateNode(tree, 'a1', (node) => ({ ...node, text: 'changed' }));
    expect(findNode(updated, 'a1')?.text).toBe('changed');
    // Sibling subtree untouched.
    expect(updated.children[1]).toBe(tree.children[1]);
  });

  it('appendChild adds a child to the right parent only', () => {
    const tree = sample();
    const child: MindMapNode = { id: 'new', text: 'New', children: [] };
    const next = appendChild(tree, 'a1', child);
    expect(findNode(next, 'a1')?.children).toEqual([child]);
    expect(appendChild(tree, 'missing', child)).toBe(tree);
  });

  it('ensureUniqueIds forces the root id and renames duplicate descendants', () => {
    const tree: MindMapNode = {
      id: 'legacy-root',
      text: 'Root',
      children: [
        { id: 'dup', text: 'One', children: [] },
        { id: 'dup', text: 'Two', children: [] },
        { id: 'root', text: 'Collides with root', children: [] },
      ],
    };
    const fixed = ensureUniqueIds(tree, createId);
    expect(fixed.id).toBe('root');
    const ids = flattenTree(fixed).map((node) => node.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids[1]).toBe('dup');
    expect(flattenTree(fixed)[2].text).toBe('Two');
  });
});
