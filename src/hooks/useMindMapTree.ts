import { useCallback, useEffect, useState } from 'react';
import { BRANCH_COLORS, MindMapNode } from '../types';
import { ROOT_ID } from '../constants';
import { appendChild, findNode, findParent, removeNode, updateNode } from '../treeUtils';
import { clusterHeight } from '../layout';
import { createId } from '../utils/id';

export type UpdateMap = (updater: (prev: MindMapNode) => MindMapNode, coalesceKey?: string) => void;

export interface MindMapApi {
  selectedNodeId: string;
  setSelectedNodeId: (id: string) => void;
  autoEditNodeId: string | null;
  clearAutoEdit: () => void;
  selectNode: (id: string) => void;
  addChild: (parentId: string, options?: { edit?: boolean }) => string;
  addSibling: (nodeId: string, options?: { edit?: boolean }) => string | null;
  updateText: (id: string, text: string) => void;
  deleteNode: (id: string) => void;
}

function createNewNode(parent: MindMapNode, newId: string): MindMapNode {
  const colorKeys = Object.keys(BRANCH_COLORS);
  if (parent.id === ROOT_ID) {
    // Balance left/right branches by the height they occupy, not child count.
    const leftChildren = parent.children.filter((child) => child.side === 'left');
    const rightChildren = parent.children.filter((child) => child.side !== 'left');
    const side = clusterHeight(leftChildren) <= clusterHeight(rightChildren) ? 'left' : 'right';
    const color = colorKeys[parent.children.length % colorKeys.length];
    return { id: newId, text: 'New Idea', side, color, children: [] };
  }
  return {
    id: newId,
    text: 'New Idea',
    side: parent.side,
    color: parent.color,
    children: [],
  };
}

export function useMindMapTree(map: MindMapNode, updateMap: UpdateMap): MindMapApi {
  const [rawSelectedId, setRawSelectedId] = useState<string>(ROOT_ID);
  const [autoEditNodeId, setAutoEditNodeId] = useState<string | null>(null);

  // If the selected node disappears (delete, undo, import), fall back to the root.
  const selectedNodeId = findNode(map, rawSelectedId) ? rawSelectedId : ROOT_ID;

  // Drop stale auto-edit requests, e.g. after undo removes the new node.
  useEffect(() => {
    if (autoEditNodeId && !findNode(map, autoEditNodeId)) {
      setAutoEditNodeId(null);
    }
  }, [autoEditNodeId, map]);

  const clearAutoEdit = useCallback(() => setAutoEditNodeId(null), []);

  const selectNode = useCallback((id: string) => {
    setRawSelectedId(id);
  }, []);

  const addChild = useCallback<MindMapApi['addChild']>(
    (parentId, options) => {
      const newId = createId('node');
      updateMap((prev) => {
        const parent = findNode(prev, parentId);
        if (!parent) return prev;
        return appendChild(prev, parentId, createNewNode(parent, newId));
      });
      setRawSelectedId(newId);
      if (options?.edit !== false) setAutoEditNodeId(newId);
      return newId;
    },
    [updateMap]
  );

  const addSibling = useCallback<MindMapApi['addSibling']>(
    (nodeId, options) => {
      if (nodeId === ROOT_ID) return null;
      const newId = createId('node');
      updateMap((prev) => {
        const target = findNode(prev, nodeId);
        const parent = findParent(prev, nodeId);
        if (!target || !parent) return prev;
        const sibling: MindMapNode = {
          id: newId,
          text: 'New Idea',
          side: target.side ?? parent.side,
          color: target.color ?? parent.color,
          children: [],
        };
        return appendChild(prev, parent.id, sibling);
      });
      setRawSelectedId(newId);
      if (options?.edit !== false) setAutoEditNodeId(newId);
      return newId;
    },
    [updateMap]
  );

  const updateText = useCallback<MindMapApi['updateText']>(
    (id, text) => {
      updateMap(
        (prev) => updateNode(prev, id, (node) => (node.text === text ? node : { ...node, text })),
        `text:${id}`
      );
    },
    [updateMap]
  );

  const deleteNode = useCallback<MindMapApi['deleteNode']>(
    (id) => {
      if (id === ROOT_ID) return;
      updateMap((prev) => removeNode(prev, id));
      setRawSelectedId(ROOT_ID);
      setAutoEditNodeId(null);
    },
    [updateMap]
  );

  return {
    selectedNodeId,
    setSelectedNodeId: selectNode,
    autoEditNodeId,
    clearAutoEdit,
    selectNode,
    addChild,
    addSibling,
    updateText,
    deleteNode,
  };
}
