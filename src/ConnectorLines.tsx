import React from 'react';
import { MindMapNode, BRANCH_COLORS } from './types';

interface ConnectorLinesProps {
  root: MindMapNode;
}

interface ConnectionData {
  id: string;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  color: string;
}

export const ConnectorLines: React.FC<ConnectorLinesProps> = ({ root }) => {
  const connections: ConnectionData[] = [];

  const collectConnections = (parent: MindMapNode) => {
    if (!parent.children) return;

    for (const child of parent.children) {
      if (
        parent.x !== undefined &&
        parent.y !== undefined &&
        child.x !== undefined &&
        child.y !== undefined
      ) {
        const isChildOnRight = (child.x ?? 0) >= (parent.x ?? 0);
        const parentHalfW = (parent.width ?? 140) / 2;
        const childHalfW = (child.width ?? 140) / 2;

        const startX = isChildOnRight ? parent.x + parentHalfW : parent.x - parentHalfW;
        const startY = parent.y;
        const endX = isChildOnRight ? child.x - childHalfW : child.x + childHalfW;
        const endY = child.y;

        const colorTheme = child.color ? BRANCH_COLORS[child.color] : undefined;
        const lineColor = colorTheme ? colorTheme.lineColor : '#94a3b8';

        connections.push({
          id: `${parent.id}->${child.id}`,
          startX,
          startY,
          endX,
          endY,
          color: lineColor,
        });
      }
      collectConnections(child);
    }
  };

  collectConnections(root);

  return (
    <g className="mindmap-connectors pointer-events-none">
      {connections.map((c) => {
        // Draw smooth S-curve cubic bezier
        const dx = (c.endX - c.startX) / 2;
        const pathData = `M ${c.startX} ${c.startY} C ${c.startX + dx} ${c.startY}, ${c.endX - dx} ${c.endY}, ${c.endX} ${c.endY}`;

        return (
          <path
            key={c.id}
            d={pathData}
            fill="none"
            stroke={c.color}
            strokeWidth="2.5"
            strokeLinecap="round"
            className="transition-all duration-200"
          />
        );
      })}
    </g>
  );
};
