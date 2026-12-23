# MindOpen

A client-side mind mapping and mind notes app. Everything runs in the browser; your work is saved to `localStorage` and can be exported/imported as JSON.

**Live demo:** <https://ahmedmyassin.github.io/mindopen/>

## Screenshots

### Mind Map

![MindOpen mind map view showing a central topic with coloured branches on both sides](docs/screenshots/mind-map.png)

### Mind Notes

![MindOpen mind notes view showing sticky notes, cards and coloured connectors on a freeform canvas](docs/screenshots/mind-notes.png)

> Screenshots show an example workspace. A fresh workspace starts minimal: only the `Central Topic` root in Mind Map and an empty notes canvas titled `Untitled Notes`.

## Features

### Mind Map

- Two-sided radial mind map with coloured branches (`BRANCH_COLORS`).
- Auto-layout: left/right sides are balanced by the height of their subtrees.
- Add child / sibling, inline edit, delete, undo / redo.
- New nodes open in edit mode immediately; double-click any node to rename it.
- Long labels wrap up to three lines and nodes grow taller automatically.
- Pan (drag the background), zoom to cursor (mouse wheel), zoom buttons, fit to content.

### Mind Notes

- Freeform canvas with sticky notes (`170 × 170`) and cards (`240 × 130`).
- Add sticky / card buttons; new notes open in edit mode immediately; double-click to edit.
- Drag to move, drag the corner handle to resize (minimum `100 × 70`).
- Colour palette for notes and connectors, delete note / connector.
- Connect mode: click a source note (highlighted), then a target note. Connecting never moves notes, and duplicate links (in either direction) are prevented.
- Undo / redo covers every note, connector and canvas change (shared history with the mind map).

### Workspace

- Both views share one undoable workspace (`WorkspaceData`), with up to 50 undo steps; rapid typing, dragging and resizing are coalesced into single steps.
- Auto-save with a short debounce (250 ms); pending changes are flushed when the tab is hidden or closed.
- Fresh workspaces start minimal: the Mind Map has only the `Central Topic` root, and Mind Notes is an empty canvas titled `Untitled Notes`.
- Each view remembers its own pan/zoom position while switching between views (not persisted across page reloads).
- Import / export JSON (see [Data format](#data-format)); an import is a single undoable step.
- Validation + migration of saved data; corrupt data is backed up and defaults are loaded with a warning banner. Storage failures (unavailable or full) show a warning banner instead of losing work silently.
- Legacy v1 saved data (`mindopen_data`, `mindopen_board_data`, view mode `board`) and legacy exports are migrated automatically.
- Last-resort `ErrorBoundary` crash screen with reload / reset-local-data options.
- Keyboard shortcuts help panel (question-mark button in the toolbar).

## Keyboard shortcuts

| Action            | Mind Map                                               | Mind Notes                                 |
| ----------------- | ------------------------------------------------------ | ------------------------------------------ |
| Add child         | `Tab`                                                  | —                                          |
| Add sibling       | `Enter`                                                | —                                          |
| Delete selected   | `Delete` / `Backspace`                                 | `Delete` / `Backspace`                     |
| Edit text         | Double-click (new nodes open in edit mode)             | Double-click (new notes open in edit mode) |
| Undo              | `Ctrl/Cmd + Z`                                         | `Ctrl/Cmd + Z`                             |
| Redo              | `Ctrl/Cmd + Shift + Z` or `Ctrl/Cmd + Y`               | same                                       |
| Cancel / deselect | `Escape` (reverts an active edit, otherwise deselects) | `Escape`                                   |
| Pan               | Drag the background                                    | Drag the background                        |
| Zoom              | Mouse wheel (zooms to cursor)                          | Mouse wheel (zooms to cursor)              |

Shortcuts are ignored while typing in an input/textarea and when focus is on a toolbar control or link; `Tab` / `Enter` / `Delete` map shortcuts only apply in Mind Map view. On a focused note or connector, `Enter` / `Space` selects it (notes) and `Delete` removes it.

## Getting started

```bash
npm install
npm run dev        # start the Vite dev server
npm run build      # typecheck + production build into dist/
npm run preview    # serve the production build
npm run typecheck  # tsc --noEmit
npm test           # Vitest (unit + component tests)
npm run lint       # ESLint
npm run format     # Prettier (format:check verifies formatting)
```

Requires Node.js 20+.

## Deploying to GitHub Pages

This repository deploys to **<https://ahmedmyassin.github.io/mindopen/>** automatically on every push to `main` via `.github/workflows/deploy.yml`:

1. `npm ci`, run the tests (`npm test`), and build (`npm run build`).
2. Upload `dist/` as a Pages artifact and deploy it in a separate `deploy` job.

The Vite config uses a relative `base: './'`, so the same build works at the domain root, under the project subpath `/mindopen/`, and on a custom domain.

**If you fork this repo**, do the one-time setup in **Settings → Pages**: set **Source** to **GitHub Actions**. The next push to `main` (or a manual run from the **Actions** tab) publishes your own copy.

No server is needed: the app is fully static, and data stays in each visitor's browser `localStorage`.

## Data format

Exported files use version 2:

```json
{
  "version": 2,
  "exportedAt": "2026-01-01T00:00:00.000Z",
  "map": { "id": "root", "text": "Central Topic", "children": [] },
  "mapTitle": "My Mind Map",
  "notes": {
    "title": "Untitled Notes",
    "items": [
      {
        "id": "sticky-…",
        "type": "sticky",
        "x": 150,
        "y": 120,
        "width": 170,
        "height": 170,
        "text": "Hello",
        "color": "#fef08a"
      }
    ],
    "connectors": [{ "id": "conn-…", "fromId": "sticky-…", "toId": "card-…", "color": "#94a3b8" }]
  }
}
```

Import accepts:

- v2 files as above;
- v1 files `{ version: 1, mindmap, mapTitle, board }`;
- a single legacy mind map (`{ id, text, children }`) — replaces only the mind map;
- a single legacy notes board (`{ title?, items, connectors }`) — replaces only the mind notes.

Unknown fields are ignored, invalid nodes/items are dropped, `shape` items (a removed unfinished type) are loaded as cards, duplicate ids are regenerated, and duplicate or dangling connectors are removed. A partial v2 file (map or notes only) keeps the missing part from the current workspace. Invalid JSON or unrecognised files show a readable alert and leave the workspace untouched.

### `localStorage` keys

| Key                                   | Contents                                             |
| ------------------------------------- | ---------------------------------------------------- |
| `mindopen_map_data`                   | Mind map tree                                        |
| `mindopen_map_title`                  | Mind map title (default `My Mind Map`)               |
| `mindopen_notes_data`                 | Mind notes document (`NotesData`)                    |
| `mindopen_view_mode`                  | `mindmap` or `notes`                                 |
| `mindopen_corrupt_backup_<timestamp>` | Raw copy of unreadable saved data, kept for recovery |

Legacy keys `mindopen_data` and `mindopen_board_data` are read when the new keys are missing and removed after a successful save.

## Project structure

```
src/
  main.tsx               entry point (mounts App inside ErrorBoundary)
  App.tsx                workspace orchestration, persistence, shortcuts, pan/zoom
  ErrorBoundary.tsx      last-resort crash screen with "reset local data"
  constants.ts           storage keys, defaults, sizes, palettes, limits
  types.ts               data model types + BRANCH_COLORS
  storage.ts             validation, normalisation, migration, export/import
  treeUtils.ts           pure mind map tree helpers
  layout.ts              mind map layout + text height estimation + bounds
  notesGeometry.ts       connector bezier geometry + notes bounds
  hooks/
    useHistory.ts        undo/redo with coalescing and history limit
    useViewport.ts       per-view pan/zoom, zoom-to-point, fit to bounds
    useMindMapTree.ts    mind map selection, add/edit/delete actions
  MindMapCanvas.tsx      transformed canvas layer for the mind map
  NodeComponent.tsx      mind map node
  ConnectorLines.tsx     mind map branch connectors
  NotesView.tsx          mind notes canvas, selection, connect/drag/resize
  NoteItemComponent.tsx  sticky/card item
  NotesConnectors.tsx    note connector arrows + delete handle
  TopBar.tsx             brand, view switch, title editor
  TitleEditor.tsx        inline title editing
  ViewToolbar.tsx        undo/redo, add/delete, zoom, fit, clear, import/export
  ShortcutsPanel.tsx     shortcuts help panel
  initialData.ts         default mind map (root only)
  initialNotesData.ts    default mind notes (empty canvas)
  utils/id.ts            collision-free id generator (crypto.randomUUID)
  __tests__/             layout, tree helpers, storage, history, App tests (62 tests)
docs/screenshots/        screenshots used in this README
```

## Enumeration conventions

- The second view is called **Mind Notes** everywhere (`ViewMode = 'mindmap' | 'notes'`, `NotesView`, `NoteItem`, `NoteConnector`, `NotesData`).
- Root node id is `ROOT_ID = 'root'`.
- Default titles are `My Mind Map` and `Untitled Notes`.
- Note item types are `sticky` and `card`; connectors are `NoteConnector`.
- The old "Board" name only remains in legacy migration code and a couple of tooltips/ARIA labels for clearing notes.

## Tooling notes

- **TypeScript 7**: `typescript-eslint` (including its parser) refuses to load with TypeScript 7 at the time of writing, so TS/TSX files are linted with `@babel/eslint-parser` (JS + React rules) while type-level checks come from `tsc --noEmit` (`strict`, `noUnusedLocals`, `noUnusedParameters`).
- ESLint 9 is used because `@babel/eslint-parser` does not support ESLint 10 yet.
- The `react-hooks/set-state-in-effect` rule is disabled: the editable draft-state sync effects (node text, note text, title, stale auto-edit ids) are intentional.

## Out of scope / possible next steps

- Touch / pointer and pinch-zoom support (currently mouse + wheel).
- Multi-select and arrow-key nudging of notes.
- A real backend or cross-device sync; multi-tab sync via the `storage` event.
- Configurable branch colours per node from the UI.
- A responsive/mobile layout for very narrow screens (toolbars stack below ~1280 px but the canvas is desktop-oriented).
- End-to-end browser tests.
