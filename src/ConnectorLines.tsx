import React from 'react';
import { BRANCH_COLORS, MindMapNode } from './types';
import { NODE_WIDTH } from './constants';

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
    for (const child of parent.children) {
      if (
        parent.x !== undefined &&
        parent.y !== undefined &&
        child.x !== undefined &&
        child.y !== undefined
      ) {
        const isChildOnRight = child.x >= parent.x;
        const parentHalfW = (parent.width ?? NODE_WIDTH) / 2;
        const childHalfW = (child.width ?? NODE_WIDTH) / 2;

        const colorTheme = child.color ? BRANCH_COLORS[child.color] : undefined;

        connections.push({
          id: `${parent.id}->${child.id}`,
          startX: isChildOnRight ? parent.x + parentHalfW : parent.x - parentHalfW,
          startY: parent.y,
          endX: isChildOnRight ? child.x - childHalfW : child.x + childHalfW,
          endY: child.y,
          color: colorTheme ? colorTheme.lineColor : '#94a3b8',
        });
      }
      collectConnections(child);
    }
  };

  collectConnections(root);

  return (
    <g className="mindmap-connectors pointer-events-none">
      {connections.map((c) => {
        // Smooth S-curve cubic bezier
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
