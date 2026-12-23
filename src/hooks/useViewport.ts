import { useCallback, useState } from 'react';
import { Bounds, ViewMode, Viewport } from '../types';
import { MAX_ZOOM, MIN_ZOOM } from '../constants';

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function centeredViewport(): Viewport {
  return { x: window.innerWidth / 2, y: window.innerHeight / 2, zoom: 1 };
}

/** Fit bounds into the window; never zooms in beyond 100%. */
function viewportForBounds(bounds: Bounds, padding = 80): Viewport {
  const width = Math.max(1, bounds.maxX - bounds.minX);
  const height = Math.max(1, bounds.maxY - bounds.minY);
  const availableWidth = Math.max(100, window.innerWidth - padding * 2);
  const availableHeight = Math.max(100, window.innerHeight - padding * 2);
  const zoom = clamp(
    Math.min(1, availableWidth / width, availableHeight / height),
    MIN_ZOOM,
    MAX_ZOOM
  );
  const centerX = (bounds.minX + bounds.maxX) / 2;
  const centerY = (bounds.minY + bounds.maxY) / 2;
  return {
    zoom,
    x: window.innerWidth / 2 - centerX * zoom,
    y: window.innerHeight / 2 - centerY * zoom,
  };
}

export interface ViewportApi {
  viewport: Viewport;
  /** Zooms around a screen point (e.g. the mouse cursor). */
  zoomAt: (clientX: number, clientY: number, factor: number) => void;
  /** Zooms around the centre of the window (toolbar buttons). */
  zoomBy: (delta: number) => void;
  setPan: (x: number, y: number) => void;
  fitBounds: (bounds: Bounds) => void;
  resetZoom: () => void;
  resetViewport: () => void;
}

/**
 * Each view mode keeps its own pan/zoom so switching between Mind Map and
 * Mind Notes never lands the user on an empty part of the canvas.
 */
export function useViewport(mode: ViewMode): ViewportApi {
  const [viewports, setViewports] = useState<Record<ViewMode, Viewport>>(() => ({
    mindmap: centeredViewport(),
    notes: centeredViewport(),
  }));
  const viewport = viewports[mode];

  const zoomAt = useCallback(
    (clientX: number, clientY: number, factor: number) => {
      setViewports((prev) => {
        const current = prev[mode];
        const nextZoom = clamp(current.zoom * factor, MIN_ZOOM, MAX_ZOOM);
        if (nextZoom === current.zoom) return prev;
        const ratio = nextZoom / current.zoom;
        const next: Viewport = {
          zoom: nextZoom,
          x: clientX - (clientX - current.x) * ratio,
          y: clientY - (clientY - current.y) * ratio,
        };
        return { ...prev, [mode]: next };
      });
    },
    [mode]
  );

  const zoomBy = useCallback(
    (delta: number) => {
      const centerX = window.innerWidth / 2;
      const centerY = window.innerHeight / 2;
      setViewports((prev) => {
        const current = prev[mode];
        const nextZoom = clamp(current.zoom + delta, MIN_ZOOM, MAX_ZOOM);
        if (nextZoom === current.zoom) return prev;
        const ratio = nextZoom / current.zoom;
        const next: Viewport = {
          zoom: nextZoom,
          x: centerX - (centerX - current.x) * ratio,
          y: centerY - (centerY - current.y) * ratio,
        };
        return { ...prev, [mode]: next };
      });
    },
    [mode]
  );

  const setPan = useCallback(
    (x: number, y: number) => {
      setViewports((prev) => {
        const current = prev[mode];
        if (current.x === x && current.y === y) return prev;
        return { ...prev, [mode]: { ...current, x, y } };
      });
    },
    [mode]
  );

  const fitBounds = useCallback(
    (bounds: Bounds) => {
      const next = viewportForBounds(bounds);
      setViewports((prev) => ({ ...prev, [mode]: next }));
    },
    [mode]
  );

  const resetZoom = useCallback(() => {
    const centerX = window.innerWidth / 2;
    const centerY = window.innerHeight / 2;
    setViewports((prev) => {
      const current = prev[mode];
      if (current.zoom === 1) return prev;
      const ratio = 1 / current.zoom;
      return {
        ...prev,
        [mode]: {
          zoom: 1,
          x: centerX - (centerX - current.x) * ratio,
          y: centerY - (centerY - current.y) * ratio,
        },
      };
    });
  }, [mode]);

  const resetViewport = useCallback(() => {
    setViewports((prev) => ({ ...prev, [mode]: centeredViewport() }));
  }, [mode]);

  return { viewport, zoomAt, zoomBy, setPan, fitBounds, resetZoom, resetViewport };
}
