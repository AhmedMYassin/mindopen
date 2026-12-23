import React from 'react';
import { MindMapNode, Viewport } from './types';
import { ConnectorLines } from './ConnectorLines';
import { NodeComponent } from './NodeComponent';

interface MindMapCanvasProps {
  layoutRoot: MindMapNode;
  nodes: MindMapNode[];
  viewport: Viewport;
  selectedNodeId: string;
  autoEditNodeId: string | null;
  onAutoEditConsumed: (id: string) => void;
  onSelectNode: (id: string) => void;
  onUpdateText: (id: string, text: string) => void;
  onAddChild: (id: string) => void;
  onDeleteNode: (id: string) => void;
}

export const MindMapCanvas: React.FC<MindMapCanvasProps> = ({
  layoutRoot,
  nodes,
  viewport,
  selectedNodeId,
  autoEditNodeId,
  onAutoEditConsumed,
  onSelectNode,
  onUpdateText,
  onAddChild,
  onDeleteNode,
}) => {
  return (
    <div
      style={{
        transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})`,
        transformOrigin: '0 0',
      }}
      className="absolute top-0 left-0 w-0 h-0 pointer-events-auto"
    >
      {/* SVG Bezier connectors layer */}
      <svg
        aria-hidden="true"
        className="overflow-visible pointer-events-none"
        style={{ position: 'absolute', top: 0, left: 0 }}
      >
        <ConnectorLines root={layoutRoot} />
      </svg>

      {/* Nodes layer */}
      {nodes.map((node) => (
        <NodeComponent
          key={node.id}
          node={node}
          isSelected={selectedNodeId === node.id}
          autoEdit={autoEditNodeId === node.id}
          onAutoEditConsumed={onAutoEditConsumed}
          onSelect={onSelectNode}
          onUpdateText={onUpdateText}
          onAddChild={onAddChild}
          onDeleteNode={onDeleteNode}
        />
      ))}
    </div>
  );
};
