import { describe, expect, it } from 'vitest';
import { MindMapNode } from '../types';
import {
  clusterHeight,
  computeMindMapLayout,
  DEFAULT_LAYOUT_OPTIONS,
  estimateLineCount,
  getMindMapBounds,
  getNodeHeight,
} from '../layout';
import { ROOT_HEIGHT, ROOT_WIDTH, NODE_HEIGHT, VERTICAL_GAP } from '../constants';

function leaf(id: string, text = id, extra: Partial<MindMapNode> = {}): MindMapNode {
  return { id, text, children: [], ...extra };
}

function branch(id: string, children: MindMapNode[], side?: 'left' | 'right'): MindMapNode {
  return { id, text: id, side, children };
}

const boundsOf = (node: MindMapNode) => {
  const halfW = (node.width ?? 0) / 2;
  const halfH = (node.height ?? 0) / 2;
  return {
    left: (node.x ?? 0) - halfW,
    right: (node.x ?? 0) + halfW,
    top: (node.y ?? 0) - halfH,
    bottom: (node.y ?? 0) + halfH,
  };
};

describe('computeMindMapLayout', () => {
  it('places the root at the origin using the root constants', () => {
    const layout = computeMindMapLayout(leaf('root', 'Central Topic'));
    expect(layout.x).toBe(0);
    expect(layout.y).toBe(0);
    expect(layout.width).toBe(ROOT_WIDTH);
    expect(layout.height).toBe(ROOT_HEIGHT);
  });

  it('expands right-side branches to positive x and left-side branches to negative x', () => {
    const tree = leaf('root', 'Root', {
      children: [branch('r1', [leaf('r1a')], 'right'), branch('l1', [leaf('l1a')], 'left')],
    });
    const layout = computeMindMapLayout(tree);
    const [r1, l1] = layout.children;
    expect(r1.x ?? 0).toBeGreaterThan(0);
    expect(l1.x ?? 0).toBeLessThan(0);
    expect(r1.children[0].x ?? 0).toBeGreaterThan(r1.x ?? 0);
    expect(l1.children[0].x ?? 0).toBeLessThan(l1.x ?? 0);
  });

  it('treats children without a side as right-side branches', () => {
    const tree = leaf('root', 'Root', { children: [branch('a', []), branch('b', [])] });
    const layout = computeMindMapLayout(tree);
    expect(layout.children.every((child) => (child.x ?? 0) > 0)).toBe(true);
  });

  it('starts each branch beyond the right edge of the root', () => {
    const tree = leaf('root', 'Root', { children: [branch('a', [], 'right')] });
    const layout = computeMindMapLayout(tree);
    const child = layout.children[0];
    const rootRight = ROOT_WIDTH / 2;
    const childLeft = (child.x ?? 0) - (child.width ?? 0) / 2;
    expect(childLeft - rootRight).toBeCloseTo(DEFAULT_LAYOUT_OPTIONS.horizontalGap, 5);
  });

  it('does not overlap sibling subtrees on the same side', () => {
    const tree = leaf('root', 'Root', {
      children: [
        branch('a', [leaf('a1'), leaf('a2'), leaf('a3')], 'right'),
        branch('b', [leaf('b1'), leaf('b2')], 'right'),
        branch('c', [], 'right'),
      ],
    });
    const layout = computeMindMapLayout(tree);
    const boxes = layout.children.map(boundsOf).sort((a, b) => a.top - b.top);
    for (let i = 1; i < boxes.length; i += 1) {
      expect(boxes[i].top).toBeGreaterThanOrEqual(boxes[i - 1].bottom + VERTICAL_GAP - 0.001);
    }
  });

  it('centres the side cluster around the root vertically', () => {
    const tree = leaf('root', 'Root', {
      children: [branch('a', [], 'right'), branch('b', [], 'right')],
    });
    const layout = computeMindMapLayout(tree);
    const [a, b] = layout.children;
    expect((a.y ?? 0) + (b.y ?? 0)).toBeCloseTo(0, 5);
  });

  it('does not mutate the input tree', () => {
    const tree = leaf('root', 'Root', { children: [branch('a', [], 'right')] });
    const snapshot = JSON.stringify(tree);
    computeMindMapLayout(tree);
    expect(JSON.stringify(tree)).toBe(snapshot);
  });
});

describe('text measurement helpers', () => {
  it('clamps line count to the configured maximum', () => {
    const longText = 'word '.repeat(60);
    expect(estimateLineCount(longText, DEFAULT_LAYOUT_OPTIONS.nodeWidth, 3)).toBe(3);
    expect(estimateLineCount('short', DEFAULT_LAYOUT_OPTIONS.nodeWidth, 3)).toBe(1);
  });

  it('grows node height with wrapped text', () => {
    const single = getNodeHeight('Goals', 168, NODE_HEIGHT, DEFAULT_LAYOUT_OPTIONS);
    const multi = getNodeHeight(
      'A much longer node label that needs to wrap onto several lines',
      168,
      NODE_HEIGHT,
      DEFAULT_LAYOUT_OPTIONS
    );
    expect(single).toBe(NODE_HEIGHT);
    expect(multi).toBeGreaterThan(single);
  });

  it('gives wrapped nodes a taller box in the layout', () => {
    const tree = leaf('root', 'Root', {
      children: [branch('a', [], 'right'), branch('b', [], 'right')],
    });
    tree.children[0].text = 'A much longer node label that needs to wrap onto several lines';
    const layout = computeMindMapLayout(tree);
    expect(layout.children[0].height!).toBeGreaterThan(layout.children[1].height!);
  });
});

describe('clusterHeight / getMindMapBounds', () => {
  it('returns 0 for an empty cluster and grows with branches', () => {
    expect(clusterHeight([])).toBe(0);
    const one = clusterHeight([leaf('a')]);
    const two = clusterHeight([leaf('a'), leaf('b')]);
    expect(one).toBeGreaterThan(0);
    expect(two).toBeGreaterThan(one);
  });

  it('bounds enclose every laid-out node', () => {
    const tree = leaf('root', 'Root', {
      children: [branch('a', [leaf('a1')], 'right'), branch('b', [leaf('b1')], 'left')],
    });
    const layout = computeMindMapLayout(tree);
    const bounds = getMindMapBounds(layout);
    const visit = (node: MindMapNode) => {
      const box = boundsOf(node);
      expect(box.left).toBeGreaterThanOrEqual(bounds.minX);
      expect(box.right).toBeLessThanOrEqual(bounds.maxX);
      expect(box.top).toBeGreaterThanOrEqual(bounds.minY);
      expect(box.bottom).toBeLessThanOrEqual(bounds.maxY);
      node.children.forEach(visit);
    };
    visit(layout);
  });
});
