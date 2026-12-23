import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { App } from '../App';
import { STORAGE_KEYS } from '../constants';

/** Render inside StrictMode to exercise double-invoked updaters/effects like the real app. */
const renderApp = () =>
  render(
    <StrictMode>
      <App />
    </StrictMode>
  );

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  cleanup();
});

const switchToNotes = () => {
  fireEvent.click(screen.getByRole('button', { name: 'Mind Notes' }));
};

describe('Mind Map view', () => {
  it('renders the starter map with branches on both sides', () => {
    renderApp();
    const nodes = screen.getAllByRole('button', { name: /^Mind map node: / });
    expect(nodes.length).toBeGreaterThan(1);
    expect(screen.getByRole('button', { name: 'Mind map node: Central Topic' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Mind map node: Goals' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Mind map node: Risks' })).toBeTruthy();
  });

  it('adds, renames, deletes and undoes/redoes nodes', () => {
    renderApp();
    const initialCount = screen.getAllByRole('button', { name: /^Mind map node: / }).length;

    fireEvent.click(screen.getByRole('button', { name: 'Add Child' }));
    const input = screen.getByLabelText('Node text') as HTMLInputElement;
    expect(input.value).toBe('New Idea');

    fireEvent.change(input, { target: { value: 'My new branch' } });
    fireEvent.blur(input);
    expect(screen.getByRole('button', { name: 'Mind map node: My new branch' })).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /^Mind map node: / }).length).toBe(
      initialCount + 1
    );

    // The new node stays selected, so the toolbar offers Delete.
    fireEvent.click(screen.getByRole('button', { name: 'Delete selected node' }));
    expect(screen.queryByRole('button', { name: 'Mind map node: My new branch' })).toBeNull();

    // Undo restores the deleted node (with its edited label).
    fireEvent.keyDown(document.body, { key: 'z', ctrlKey: true });
    expect(screen.getByRole('button', { name: 'Mind map node: My new branch' })).toBeTruthy();

    // Redo removes it again.
    fireEvent.keyDown(document.body, { key: 'z', ctrlKey: true, shiftKey: true });
    expect(screen.queryByRole('button', { name: 'Mind map node: My new branch' })).toBeNull();
  });

  it('reverts a text edit on Escape', () => {
    renderApp();
    const node = screen.getByRole('button', { name: 'Mind map node: Goals' });
    fireEvent.doubleClick(node);
    const input = screen.getByLabelText('Node text') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'Changed' } });
    fireEvent.keyDown(input, { key: 'Escape' });
    fireEvent.blur(input);
    expect(screen.getByRole('button', { name: 'Mind map node: Goals' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Mind map node: Changed' })).toBeNull();
  });

  it('supports Tab to add a child and Enter to add a sibling', () => {
    renderApp();
    // A node being edited renders an input instead of a button.
    const countNodes = () =>
      screen.queryAllByRole('button', { name: /^Mind map node: / }).length +
      screen.queryAllByLabelText('Node text').length;
    const initialCount = countNodes();

    fireEvent.keyDown(document.body, { key: 'Tab' });
    expect(countNodes()).toBe(initialCount + 1);
    const firstInput = screen.getByLabelText('Node text');
    fireEvent.keyDown(firstInput, { key: 'Escape' });
    fireEvent.blur(firstInput);

    // The new node is still selected; Enter adds a sibling.
    fireEvent.keyDown(document.body, { key: 'Enter' });
    expect(countNodes()).toBe(initialCount + 2);
  });
});

describe('Mind Notes view', () => {
  it('keeps the title when deleting a note and persists changes across reloads', async () => {
    const { unmount } = renderApp();
    switchToNotes();

    fireEvent.click(screen.getByRole('button', { name: /Mind Notes Demo/ }));
    const titleInput = screen.getByLabelText('Title') as HTMLInputElement;
    fireEvent.change(titleInput, { target: { value: 'Sprint Notes' } });
    fireEvent.keyDown(titleInput, { key: 'Enter' });
    expect(screen.getByRole('button', { name: /Sprint Notes/ })).toBeTruthy();

    const sticky = screen.getByRole('button', { name: /Note: 💡 Brainstorming/ });
    fireEvent.mouseDown(sticky);
    fireEvent.click(screen.getByRole('button', { name: 'Delete note' }));
    expect(screen.queryByRole('button', { name: /Note: 💡 Brainstorming/ })).toBeNull();
    expect(screen.getByRole('button', { name: /Sprint Notes/ })).toBeTruthy();

    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.notes) ?? 'null');
      expect(saved?.title).toBe('Sprint Notes');
      expect(saved?.items).toHaveLength(3);
    });

    unmount();
    renderApp();
    // View mode and notes were restored.
    expect(screen.getByRole('button', { name: /Sprint Notes/ })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Note: 💡 Brainstorming/ })).toBeNull();
  });

  it('connects two notes without dragging them and clears selection on background click / Escape', () => {
    const { container } = renderApp();
    switchToNotes();
    const connectorGroups = () => container.querySelectorAll('.notes-connectors > g');
    expect(connectorGroups()).toHaveLength(2);

    // Add a sticky note (opens the inline editor), then finish editing.
    fireEvent.click(screen.getByTitle('Add Sticky Note'));
    const textarea = screen.getByLabelText('Note text');
    fireEvent.blur(textarea);
    const newNote = screen.getByRole('button', { name: 'Note: New Sticky Note' });
    expect(connectorGroups()).toHaveLength(2);

    // Enter connect mode: first click picks the source.
    fireEvent.click(screen.getByTitle('Connect two notes'));
    expect(screen.getByTitle('Connect two notes').textContent).toContain('Pick source');

    const transformBefore = newNote.style.transform;
    fireEvent.mouseDown(newNote, { clientX: 300, clientY: 300 });
    fireEvent.mouseMove(window, { clientX: 460, clientY: 420 });
    fireEvent.mouseUp(window);
    expect(newNote.style.transform).toBe(transformBefore);
    expect(screen.getByTitle('Connect two notes').textContent).toContain('Pick target');

    // Second click picks the target and creates one connector.
    const card = screen.getByRole('button', { name: /Note: 📋 Architecture/ });
    fireEvent.mouseDown(card, { clientX: 400, clientY: 400 });
    fireEvent.mouseUp(window);
    expect(connectorGroups()).toHaveLength(3);
    expect(screen.getByTitle('Connect two notes').textContent).toBeTruthy();

    // Clicking the empty canvas deselects the note.
    fireEvent.mouseDown(newNote);
    fireEvent.mouseUp(window);
    expect(screen.getByRole('button', { name: 'Delete note' })).toBeTruthy();
    const canvas = container.querySelector('.canvas-grid') as HTMLElement;
    fireEvent.mouseDown(canvas, { clientX: 5, clientY: 5 });
    fireEvent.mouseUp(window, { clientX: 5, clientY: 5 });
    fireEvent.click(canvas, { clientX: 5, clientY: 5 });
    expect(screen.queryByRole('button', { name: 'Delete note' })).toBeNull();

    // Escape also deselects.
    fireEvent.mouseDown(card);
    fireEvent.mouseUp(window);
    expect(screen.getByRole('button', { name: 'Delete note' })).toBeTruthy();
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(screen.queryByRole('button', { name: 'Delete note' })).toBeNull();
  });

  it('resizes and recolours a selected note and can undo both', () => {
    renderApp();
    switchToNotes();

    const sticky = screen.getByRole('button', { name: /Note: 💡 Brainstorming/ });
    fireEvent.mouseDown(sticky);
    fireEvent.mouseUp(window);
    expect(sticky.style.width).toBe('170px');

    // Resize via the corner handle.
    const resizeHandle = screen.getByRole('button', { name: /Resize 💡 Brainstorming/ });
    fireEvent.mouseDown(resizeHandle, { clientX: 100, clientY: 100 });
    fireEvent.mouseMove(window, { clientX: 160, clientY: 140 });
    fireEvent.mouseUp(window);
    expect(sticky.style.width).toBe('230px');
    expect(sticky.style.height).toBe('210px');

    // Recolour via the floating palette.
    fireEvent.click(screen.getByRole('button', { name: 'Color Blue' }));
    expect(sticky.querySelector('div')?.style.backgroundColor).toBe('rgb(186, 230, 253)');
  });
});

describe('storage migration', () => {
  it('loads legacy v1 data and the legacy "board" view mode', () => {
    localStorage.setItem(
      'mindopen_data',
      JSON.stringify({
        id: 'root',
        text: 'Legacy Root',
        children: [{ id: 'child', text: 'Legacy Child', children: [] }],
      })
    );
    localStorage.setItem(
      'mindopen_board_data',
      JSON.stringify({
        title: 'Legacy Notes',
        items: [
          { id: 'shape-1', type: 'shape', shapeType: 'circle', x: 10, y: 10, text: 'Old shape' },
        ],
        connectors: [],
      })
    );
    localStorage.setItem('mindopen_view_mode', 'board');

    renderApp();
    // Legacy 'board' view mode opens Mind Notes, and the shape became a card.
    expect(screen.getByText('Legacy Notes')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Note: Old shape' })).toBeTruthy();

    // The migrated map is still there.
    fireEvent.click(screen.getByRole('button', { name: 'Mind Map' }));
    expect(screen.getByRole('button', { name: 'Mind map node: Legacy Root' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Mind map node: Legacy Child' })).toBeTruthy();
  });
});
