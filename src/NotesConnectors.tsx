import React from 'react';
import { NoteConnector, NoteItem } from './types';
import { DEFAULT_CONNECTOR_COLOR, SELECTED_CONNECTOR_COLOR } from './constants';
import { computeConnectorGeometry } from './notesGeometry';

interface NotesConnectorsProps {
  items: NoteItem[];
  connectors: NoteConnector[];
  selectedConnectorId?: string | null;
  onSelectConnector?: (id: string) => void;
  onDeleteConnector?: (id: string) => void;
}

export const NotesConnectors: React.FC<NotesConnectorsProps> = ({
  items,
  connectors,
  selectedConnectorId,
  onSelectConnector,
  onDeleteConnector,
}) => {
  const itemMap = React.useMemo(() => {
    const map = new Map<string, NoteItem>();
    items.forEach((item) => map.set(item.id, item));
    return map;
  }, [items]);

  return (
    <g className="notes-connectors">
      <defs>
        <marker
          id="notes-arrow"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path d="M 0 1 L 10 5 L 0 9 z" fill={DEFAULT_CONNECTOR_COLOR} />
        </marker>
        <marker
          id="notes-arrow-selected"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path d="M 0 1 L 10 5 L 0 9 z" fill={SELECTED_CONNECTOR_COLOR} />
        </marker>
      </defs>

      {connectors.map((conn) => {
        const from = itemMap.get(conn.fromId);
        const to = itemMap.get(conn.toId);
        if (!from || !to) return null;

        const { path, midX, midY } = computeConnectorGeometry(from, to);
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

            {/* Visible connector line */}
            <path
              d={path}
              fill="none"
              stroke={
                isSelected ? SELECTED_CONNECTOR_COLOR : (conn.color ?? DEFAULT_CONNECTOR_COLOR)
              }
              strokeWidth={isSelected ? '3' : '2'}
              strokeDasharray={isSelected ? undefined : '4 4'}
              markerEnd={isSelected ? 'url(#notes-arrow-selected)' : 'url(#notes-arrow)'}
              className="transition-all duration-75 pointer-events-none"
            />

            {/* Delete button on the connector midpoint */}
            <g
              role="button"
              tabIndex={0}
              aria-label="Delete connector"
              transform={`translate(${midX - 11}, ${midY - 11})`}
              className={`cursor-pointer pointer-events-auto transition-opacity focus-visible:opacity-100 ${
                isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
              }`}
              onClick={(e) => {
                e.stopPropagation();
                onDeleteConnector?.(conn.id);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  e.stopPropagation();
                  onDeleteConnector?.(conn.id);
                }
              }}
            >
              <circle
                cx="11"
                cy="11"
                r="11"
                fill="#ffffff"
                stroke={SELECTED_CONNECTOR_COLOR}
                strokeWidth="1.5"
                className="hover:fill-rose-50"
              />
              <path
                d="M 8 8 L 14 14 M 14 8 L 8 14"
                stroke={SELECTED_CONNECTOR_COLOR}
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
