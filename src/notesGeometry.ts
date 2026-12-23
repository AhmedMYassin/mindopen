import { Bounds, NoteItem, Point } from './types';

export interface ConnectorGeometry {
  /** SVG path string in world coordinates. */
  path: string;
  /** Approximate midpoint of the curve (t = 0.5). */
  midX: number;
  midY: number;
}

/** Smooth cubic bezier from the centre of `from` to the centre of `to`. */
export function computeConnectorGeometry(from: NoteItem, to: NoteItem): ConnectorGeometry {
  const x1 = from.x + from.width / 2;
  const y1 = from.y + from.height / 2;
  const x2 = to.x + to.width / 2;
  const y2 = to.y + to.height / 2;

  const dx = x2 - x1;
  const dy = y2 - y1;
  const cx1 = x1 + dx * 0.25;
  const cy1 = y1 + dy * 0.1;
  const cx2 = x1 + dx * 0.75;
  const cy2 = y2 - dy * 0.1;

  const midX = 0.125 * x1 + 0.375 * cx1 + 0.375 * cx2 + 0.125 * x2;
  const midY = 0.125 * y1 + 0.375 * cy1 + 0.375 * cy2 + 0.125 * y2;

  return {
    path: `M ${x1} ${y1} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${x2} ${y2}`,
    midX,
    midY,
  };
}

export function getConnectorMidpoint(from: NoteItem, to: NoteItem): Point {
  const { midX, midY } = computeConnectorGeometry(from, to);
  return { x: midX, y: midY };
}

/** Bounding box around all notes, or null when the notes board is empty. */
export function getNotesBounds(items: NoteItem[]): Bounds | null {
  if (items.length === 0) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const item of items) {
    minX = Math.min(minX, item.x);
    minY = Math.min(minY, item.y);
    maxX = Math.max(maxX, item.x + item.width);
    maxY = Math.max(maxY, item.y + item.height);
  }
  return { minX, minY, maxX, maxY };
}
