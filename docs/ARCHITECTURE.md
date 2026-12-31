# Architecture

IdeaAtlas is split into a domain layer, a browser persistence layer, and a presentation layer. This keeps knowledge rules testable without a WebGL context.

## System overview

~~~mermaid
flowchart TD
  UI[React workspace UI] --> Domain[Atlas domain model]
  UI --> Graph[Three.js / React Three Fiber scene]
  Domain --> Hook[useAtlas persistence hook]
  Hook --> Store[(Browser localStorage)]
  Backup[JSON import / export] --> Domain
  Domain --> Tests[Vitest unit tests]
  Routes[TanStack Router] --> UI
~~~

## Main modules

| Module | Responsibility |
| --- | --- |
| src/features/atlas/model.ts | Entry and relationship types, seed data, filtering, graph-neighbour lookup, safe import parsing |
| src/features/atlas/use-atlas.ts | Loads, validates, and persists the versioned browser workspace |
| src/features/atlas/AtlasApp.tsx | Dashboard, search, filters, editor, detail panel, settings, and route-aware workspace views |
| src/features/atlas/observatory.ts | Pure evidence coverage, degree, tag frequencies, bounded deterministic preview layout |
| src/features/atlas/Observatory.tsx | Map-first knowledge overview, local filters and accessible SVG selection |
| src/features/atlas/Graph.tsx | 3D scene plus accessible SVG rendering for flat 2D and focus-radial layouts |
| src/features/atlas/relationship-visuals.ts | Shared relationship color, line-pattern, and accessible legend rules |
| src/features/atlas/snapshot-diff.ts | Snapshot comparison for added, removed, and retyped relationships |
| src/features/atlas/layout2d.ts | Deterministic 2D positions and selected-node radial neighbourhood layout |
| src/features/atlas/layout3d.ts | Deterministic ID-based 3D node positions |
| src/features/atlas/model.ts | Unbounded breadth-first traversal of all ideas reachable from a selected entry |
| src/features/atlas/BackupControls.tsx | JSON backup, read-only share-link import/copy, and offline HTML viewer export |
| src/features/atlas/CommandPalette.tsx | Keyboard-first command palette for workspace actions, graph layouts, discovery insights, and entry search |
| src/routes | TanStack Start route definitions and application shell |

## Data model

An atlas contains two collections:

- **Entries** have a stable ID, title, note, type (Idea, Discovery, or Project), tags, demo marker, and update timestamp.
- **Relationships** are undirected links between two different existing entry IDs.

The model rejects malformed records, duplicate IDs, missing relationship endpoints, self-links, and oversized imports. Reversed duplicate relationships are normalized to a single connection.

Relationship kinds remain undirected connections: a type labels the user's declared semantic category of a link, not an automatic truth judgment or directional/causal claim. The single source of truth is `RELATIONSHIP_TYPES` in `model.ts`: `related-to`, `supports`, `challenges`, `extends`, and `cites`. The `parseData` boundary upgrades legacy untyped links to `related-to` and rejects unsupported kinds. New links default to `related-to`, and editing an entry preserves existing relationship types while applying the editor's selected type only to newly added connections. The 3D and SVG graph renderers consume the same type list for their color-and-line-pattern vocabulary and compact legend. Snapshot comparisons count a change to an existing link's type as a reclassification rather than as a new or deleted connection.

## Persistence and privacy

- Workspace data is stored under the versioned ideaatlas.v1 localStorage key.
- No account, application server, external API key, or cloud database is required.
- The app does not intentionally transmit workspace content.
- JSON backups are created and restored in the browser.
- Clearing site data or changing browsers/devices does not migrate the workspace; users should export a backup first.

This is a local-first design, not an encrypted vault. Anyone with access to the same browser profile may be able to access its stored workspace.

## Rendering decisions

- The immersive graph is rendered with Three.js through React Three Fiber and Drei; flat and radial layouts use accessible SVG without WebGL.
- Node positions are generated deterministically from entry order, so the same collection produces a stable layout.
- The overview uses a bounded SVG knowledge map (up to 36 entries); Three.js loads only when opting into the live WebGL hero or opening the full atlas. The paused hero renders on demand, and orbit pauses off-screen or with reduced-motion preference. Lens choices are ephemeral; bookmarkable workspace search and filters apply first. The chart is schematic, not an inference about idea truth. The workspace summary excludes sample data from suggested personal tasks.
- System typography avoids external font requests.
- The production output is a client-only SPA shell. `src/client.tsx` mounts the client tree rather than hydrating the masked shell metadata, which previously produced a recoverable React mismatch. Dev mode retains normal hydration. The static preview server serves the same built files and supports route fallback.
- Device pixel ratio is capped to reduce GPU cost on integrated graphics.
- Reduced-motion preferences start the graph paused; users can also pause animation and reset the camera.

## Quality strategy

Pure domain rules and UI flows are tested with Vitest and Playwright. GitHub Actions installs the committed Bun lockfile, runs strict TypeScript, ESLint, the test suite, a production build, and browser smoke tests on pushes and pull requests to main.

- The selected graph layout is stored in TanStack route search state, so 3D, 2D, and radial views can be bookmarked and shared.
- Flat 2D positions are generated from stable entry IDs; radial mode centres the selected entry and separates direct neighbours from the rest of the visible graph.
