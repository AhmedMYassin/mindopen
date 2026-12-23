import { describe, expect, it } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useHistory } from '../hooks/useHistory';

describe('useHistory', () => {
  it('records undo/redo steps', () => {
    const { result } = renderHook(() => useHistory<number>(0));
    expect(result.current.canUndo).toBe(false);
    expect(result.current.canRedo).toBe(false);

    act(() => result.current.set(1));
    act(() => result.current.set((prev) => prev + 1));
    expect(result.current.present).toBe(2);
    expect(result.current.canUndo).toBe(true);

    act(() => result.current.undo());
    expect(result.current.present).toBe(1);
    expect(result.current.canRedo).toBe(true);

    act(() => result.current.undo());
    expect(result.current.present).toBe(0);
    expect(result.current.canUndo).toBe(false);

    act(() => result.current.redo());
    expect(result.current.present).toBe(1);

    act(() => result.current.set(5));
    expect(result.current.canRedo).toBe(false);
  });

  it('ignores updates that return the same value', () => {
    const { result } = renderHook(() => useHistory<{ value: number }>({ value: 1 }));
    const initial = result.current.present;
    act(() => result.current.set((prev) => prev));
    expect(result.current.present).toBe(initial);
    expect(result.current.canUndo).toBe(false);
  });

  it('coalesces consecutive updates sharing a coalesce key', () => {
    const { result } = renderHook(() => useHistory<string>('', { coalesceMs: 10_000 }));
    act(() => {
      result.current.set('a', 'typing');
      result.current.set('ab', 'typing');
      result.current.set('abc', 'typing');
    });
    expect(result.current.present).toBe('abc');

    act(() => result.current.undo());
    expect(result.current.present).toBe('');

    // A different key starts a new step.
    act(() => {
      result.current.set('first', 'typing');
      result.current.set('second', 'other');
    });
    act(() => result.current.undo());
    expect(result.current.present).toBe('first');
  });

  it('coalescing resets after undo', () => {
    const { result } = renderHook(() => useHistory<string>('', { coalesceMs: 10_000 }));
    act(() => result.current.set('a', 'typing'));
    act(() => result.current.undo());
    expect(result.current.present).toBe('');
    act(() => result.current.set('b', 'typing'));
    expect(result.current.present).toBe('b');
    act(() => result.current.undo());
    expect(result.current.present).toBe('');
  });

  it('caps history at the configured limit', () => {
    const { result } = renderHook(() => useHistory<number>(0, { limit: 3 }));
    act(() => {
      result.current.set(1);
      result.current.set(2);
      result.current.set(3);
      result.current.set(4);
      result.current.set(5);
    });
    expect(result.current.present).toBe(5);
    act(() => result.current.undo());
    expect(result.current.present).toBe(4);
    act(() => result.current.undo());
    act(() => result.current.undo());
    expect(result.current.present).toBe(2);
    expect(result.current.canUndo).toBe(false);
  });

  it('reset records a single undoable step', () => {
    const { result } = renderHook(() => useHistory<number>(0));
    act(() => result.current.reset(10));
    expect(result.current.present).toBe(10);
    act(() => result.current.undo());
    expect(result.current.present).toBe(0);
    act(() => result.current.redo());
    expect(result.current.present).toBe(10);
  });
});
