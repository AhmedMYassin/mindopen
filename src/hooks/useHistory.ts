import { useCallback, useState } from 'react';
import { HISTORY_COALESCE_MS, HISTORY_LIMIT } from '../constants';

interface HistoryState<T> {
  past: T[];
  present: T;
  future: T[];
  /** Tracks the last coalescable edit so consecutive edits merge into one undo step. */
  lastCoalesce: { key: string; time: number } | null;
}

export interface HistoryOptions {
  limit?: number;
  coalesceMs?: number;
}

export interface HistoryApi<T> {
  present: T;
  canUndo: boolean;
  canRedo: boolean;
  /**
   * Applies an update as a new undo step. When `coalesceKey` is given, rapid
   * consecutive updates with the same key (typing, dragging, resizing) merge
   * into the previous step instead of flooding the history.
   */
  set: (updater: T | ((prev: T) => T), coalesceKey?: string) => void;
  undo: () => void;
  redo: () => void;
  /** Replaces the value and records one undoable step. */
  reset: (value: T) => void;
}

/**
 * Undo/redo history for a single value.
 *
 * Every state updater below is pure: React may invoke updaters more than once
 * (StrictMode), so coalescing state lives inside the state object rather than
 * in a mutable ref.
 */
export function useHistory<T>(
  initialValue: T | (() => T),
  options: HistoryOptions = {}
): HistoryApi<T> {
  const limit = options.limit ?? HISTORY_LIMIT;
  const coalesceMs = options.coalesceMs ?? HISTORY_COALESCE_MS;

  const [state, setState] = useState<HistoryState<T>>(() => ({
    past: [],
    present: typeof initialValue === 'function' ? (initialValue as () => T)() : initialValue,
    future: [],
    lastCoalesce: null,
  }));

  const set = useCallback<HistoryApi<T>['set']>(
    (updater, coalesceKey) => {
      const now = Date.now();
      setState((prev) => {
        const next =
          typeof updater === 'function' ? (updater as (current: T) => T)(prev.present) : updater;
        if (Object.is(next, prev.present)) return prev;

        const last = prev.lastCoalesce;
        const shouldCoalesce =
          coalesceKey !== undefined &&
          last !== null &&
          last.key === coalesceKey &&
          now - last.time < coalesceMs;
        const nextCoalesce = coalesceKey !== undefined ? { key: coalesceKey, time: now } : null;

        if (shouldCoalesce) {
          return { past: prev.past, present: next, future: [], lastCoalesce: nextCoalesce };
        }

        const past = [...prev.past, prev.present];
        if (past.length > limit) past.splice(0, past.length - limit);
        return { past, present: next, future: [], lastCoalesce: nextCoalesce };
      });
    },
    [coalesceMs, limit]
  );

  const undo = useCallback(() => {
    setState((prev) => {
      if (prev.past.length === 0) return prev;
      const previous = prev.past[prev.past.length - 1];
      return {
        past: prev.past.slice(0, -1),
        present: previous,
        future: [prev.present, ...prev.future].slice(0, limit),
        lastCoalesce: null,
      };
    });
  }, [limit]);

  const redo = useCallback(() => {
    setState((prev) => {
      if (prev.future.length === 0) return prev;
      const [next, ...rest] = prev.future;
      const past = [...prev.past, prev.present];
      if (past.length > limit) past.splice(0, past.length - limit);
      return { past, present: next, future: rest, lastCoalesce: null };
    });
  }, [limit]);

  const reset = useCallback(
    (value: T) => {
      setState((prev) => {
        if (Object.is(prev.present, value)) return prev;
        const past = [...prev.past, prev.present];
        if (past.length > limit) past.splice(0, past.length - limit);
        return { past, present: value, future: [], lastCoalesce: null };
      });
    },
    [limit]
  );

  return {
    present: state.present,
    canUndo: state.past.length > 0,
    canRedo: state.future.length > 0,
    set,
    undo,
    redo,
    reset,
  };
}
