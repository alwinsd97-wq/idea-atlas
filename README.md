# IdeaAtlas

[![CI](https://github.com/alwinsd97-wq/idea-atlas/actions/workflows/ci.yml/badge.svg)](https://github.com/alwinsd97-wq/idea-atlas/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

A local-first knowledge mapping application built with React, TanStack Start, Three.js, and React Three Fiber. No sign-up or external API keys are required.

## Main interactions
- **Overview:** a preview of your universe, workspace totals, and recent entries.
- **New entry:** capture an idea, discovery, or project. Add a note, comma-separated tags, and select related entries.
- **Entry details:** click an entry card, graph node, label, or the atlas entry list. Follow connected thoughts; edit or delete from the panel.
- **My atlas:** full-screen 3D navigation. Drag to orbit, scroll/pinch to zoom, right-drag or two-finger drag to pan. Click a node to focus. Use Pause motion and Reset camera. A keyboard-accessible entry list provides an alternative to picking nodes.
- **Search and filters:** search across titles, notes, and tags. Combine a type and tag filter. Filter state is in the URL. All entries provides the complete collection; Tags shows topic groups.
- **Workspace settings:** clear only demo content (keeps personal entries), or reset the entire workspace to the original demo. Destructive actions require confirmation.

## Persistence
The `ideaatlas.v1` browser storage key contains entries and undirected relationships. The seed is clearly labeled DEMO. All information remains on the current browser/device; it is not synced or backed up. Browser storage failures are shown visibly and changes are not reported as saved. Clearing browser data removes the workspace.

## Architecture
`src/features/atlas/model.ts` contains pure, tested entry/relationship rules. `use-atlas.ts` owns validated loading and saving. `Graph.tsx` owns the 3D presentation and camera navigation. `AtlasApp.tsx` owns the workspace interface, detail panels, and editor. `/` and `/atlas` are file-based routes and share the workspace UI. Animation uses frame refs rather than React state, pixel ratio is capped at 1.5, and reduced motion starts the graph paused.

## Development

Requirements: [Bun](https://bun.sh/) and Git.

```bash
git clone https://github.com/alwinsd97-wq/idea-atlas.git
cd idea-atlas
bun install
bun run dev
```

Quality checks:

```bash
bun run test -- --maxWorkers=2
bun run build
bun run lint
```


## Backups

IdeaAtlas stores data locally in your browser. Use **Workspace settings → Backup & portability → Export backup** to download a JSON backup. On another browser or device, open the same settings and choose **Import backup**. Import replaces the current atlas after validation; keep a copy of your previous backup before restoring. No data is uploaded by these actions.

## Continuous integration

Every push and pull request runs the automated test suite and a production build through GitHub Actions. The workflow uses Bun and the committed lockfile to keep dependency installation reproducible.
