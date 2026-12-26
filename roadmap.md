# IdeaAtlas roadmap

## Foundation and confidence — implemented on the feature branch

- [x] Responsive workspace dashboard and entry management.
- [x] Local-first persistence with clearly labelled demo content.
- [x] Interactive 3D atlas with deterministic ID-based node positions.\n- [x] Unlimited-depth idea-chain traversal, branch-from-selection creation, and progressive chain exploration.
- [x] Search, type filters, tags, and route-persisted view state.
- [x] Portable JSON export and validated restore.
- [x] Named local snapshots with notes, restore, and deletion (up to 20).
- [x] Snapshot comparison summaries for added, removed, and modified entries and connections.
- [x] Evidence trails with validated HTTP(S) links for sources, experiments, and counter-arguments.
- [x] Graph focus mode: selected node and direct neighbors stay prominent; unrelated nodes and edges dim.
- [x] Node scale reflects connection degree; labels appear on hover or selection.
- [x] Reduced-motion preference respected by graph motion.
- [x] Keyboard shortcuts: / focuses search and Escape clears selection when no dialog is open.
- [x] Mobile entry inspector presented as a bottom sheet.
- [x] Unit/component tests and Playwright browser smoke tests.
- [x] GitHub Actions lint, test, production build, and browser test jobs.

## IdeaAtlas 2.0 — next opportunities

- [x] Alternative graph layouts: flat 2D and focus-radial, with shareable route state.
- [ ] Read-only share links for small atlases and standalone JSON viewer exports.
- [ ] Instanced rendering and performance profiling for large atlases.
- [ ] Optional encrypted backups and user-controlled sync.

## Intelligence exploration direction

- [x] Add a local Discovery Lab that ranks unconnected idea pairs using shared tags and common neighbours, explains each signal, and lets users accept a connection.
- [x] Add typed relationships (supports, challenges, extends, cites, and related-to), with backwards-compatible normalization of older untyped links.
- [ ] Extend local graph discovery with bridge-node analysis and unexplored paths.
- [ ] Add a sourced AI/AGI/ASI research workspace with explicit evidence and hypothesis labels.
- [ ] Add a transparent hypothetical scenario builder for intelligence-evolution assumptions.
- [ ] Add optional AI-provider adapters without making external APIs mandatory.
