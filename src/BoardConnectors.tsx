import React from 'react';
import { BoardItem, BoardConnector } from './types';
import { X } from 'lucide-react';

interface BoardConnectorsProps {
  items: BoardItem[];
  connectors: BoardConnector[];
  selectedConnectorId?: string | null;
  onSelectConnector?: (id: string | null) => void;
  onDeleteConnector?: (id: string) => void;
}

export const BoardConnectors: React.FC<BoardConnectorsProps> = ({
  items,
  connectors,
  selectedConnectorId,
  onSelectConnector,
  onDeleteConnector,
}) => {
  const itemMap = React.useMemo(() => {
    const map = new Map<string, BoardItem>();
    items.forEach((item) => map.set(item.id, item));
    return map;
  }, [items]);

  return (
    <g>
      <defs>
        <marker
          id="board-arrow"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#94a3b8" />
        </marker>
        <marker
          id="board-arrow-selected"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#ef4444" />
        </marker>
      </defs>

      {connectors.map((conn) => {
        const from = itemMap.get(conn.fromId);
        const to = itemMap.get(conn.toId);
        if (!from || !to) return null;

        // Centers of cards
        const x1 = from.x + from.width / 2;
        const y1 = from.y + from.height / 2;
        const x2 = to.x + to.width / 2;
        const y2 = to.y + to.height / 2;

        // Calculate control points for smooth curved line
        const dx = x2 - x1;
        const dy = y2 - y1;
        const cx1 = x1 + dx * 0.25;
        const cy1 = y1 + dy * 0.1;
        const cx2 = x1 + dx * 0.75;
        const cy2 = y2 - dy * 0.1;

        // Midpoint of curve for delete button position (approximate bezier t=0.5)
        const midX = 0.125 * x1 + 0.375 * cx1 + 0.375 * cx2 + 0.125 * x2;
        const midY = 0.125 * y1 + 0.375 * cy1 + 0.375 * cy2 + 0.125 * y2;

        const path = `M ${x1} ${y1} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${x2} ${y2}`;
        const isSelected = selectedConnectorId === conn.id;

        return (
          <g key={conn.id} className="group">
            {/* Invisible thick hit area for easier clicking */}
            <path
              d={path}
              fill="none"
              stroke="transparent"
              strokeWidth="20"
              className="cursor-pointer pointer-events-auto"
              onClick={(e) => {
                e.stopPropagation();
                onSelectConnector?.(conn.id);
              }}
            />

            {/* Visible Connector line */}
            <path
              d={path}
              fill="none"
              stroke={isSelected ? '#ef4444' : conn.color || '#94a3b8'}
              strokeWidth={isSelected ? '3' : '2'}
              strokeDasharray={isSelected ? undefined : '4 4'}
              markerEnd={isSelected ? 'url(#board-arrow-selected)' : 'url(#board-arrow)'}
              className="transition-all duration-75 pointer-events-none"
            />

            {/* Delete button on the connector midpoint */}
            <g
              transform={`translate(${midX - 11}, ${midY - 11})`}
              className={`cursor-pointer pointer-events-auto transition-opacity ${
                isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
              }`}
              onClick={(e) => {
                e.stopPropagation();
                onDeleteConnector?.(conn.id);
              }}
            >
              <circle
                cx="11"
                cy="11"
                r="11"
                fill="#ffffff"
                stroke="#ef4444"
                strokeWidth="1.5"
                className="shadow-sm hover:fill-rose-50"
              />
              <path
                d="M 8 8 L 14 14 M 14 8 L 8 14"
                stroke="#ef4444"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </g>
          </g>
        );
      })}
    </g>
  );
};
