# IdeaAtlas

<p align="center">
  <strong>An observatory for connected thinking.</strong><br />
  Capture ideas, trace their evidence, and explore the map they form.
</p>

<p align="center">
  <a href="https://github.com/alwinsd97-wq/idea-atlas/actions/workflows/ci.yml"><img src="https://github.com/alwinsd97-wq/idea-atlas/actions/workflows/ci.yml/badge.svg" alt="CI status" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-76dccc.svg" alt="MIT license" /></a>
  <img src="https://img.shields.io/badge/React-19-61dafb.svg" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178c6.svg" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Local--first-yes-76dccc.svg" alt="Local-first" />
</p>

IdeaAtlas is a local-first knowledge mapping application. It gives ideas, discoveries, and projects a place to live—and makes the relationships between them visible through an interactive 3D graph.

**No sign-up. No API keys. No cloud account.** Your workspace stays in the current browser profile.

[Open IdeaAtlas](https://alwinsd97-wq.github.io/idea-atlas/) · [Run locally](#run-locally)

![IdeaAtlas Observatory with twelve labelled demo entries, local evidence lenses and field report](docs/screenshots/observatory.webp)

<details><summary>Live WebGL field with orbit controls</summary>

![IdeaAtlas live 3D WebGL constellation, rendered from the same sample data](docs/screenshots/webgl.webp)

</details>

## Why IdeaAtlas?

Notes are easy to collect and hard to connect. IdeaAtlas treats a personal knowledge base as a network instead of a pile of documents. Capture a thought, link it to related entries, and explore the paths between them.

## Features

- **Observatory:** explore a lightweight, keyboard-navigable constellation field with evidence and unconnected-entry lenses, or opt into a live WebGL hero with orbit and reset controls. The field report counts recorded links and attached references; references are not verified claims.
- **Capture and organise:** create, edit, and delete ideas, discoveries, and projects.
- **Connect thoughts:** create typed, undirected relationships (supports, challenges, extends, cites, related-to) and move between connected entries.
- **Grow idea chains:** branch from any selected idea, keep branching from new ideas without a fixed depth cap, and explore every reachable connection in incrementally loaded layers.
- **Explore in 3D, 2D, or radial:** orbit the immersive universe, use a lightweight SVG map, or centre a selected idea and its direct neighbours. Layout choice is bookmarkable.
- **Find anything:** search titles, notes, and tags; combine type and tag filters.
- **Keep context:** search and filter state is represented in route query parameters.
- **Protect personal work:** demo entries are clearly labelled; clear demo content without removing personal entries.
- **Portable data:** export a JSON backup and restore it after validation.
- **Atlas snapshots:** save up to 20 named local checkpoints with notes, restore earlier states, delete old snapshots, and compare entry/connection changes.
- **Evidence trails:** attach validated HTTP(S) sources, experiments, and counter-arguments to individual ideas.
- **Discover locally:** inspect bridge ideas, get explainable suggestions, and calculate paths between entries without sending data to an AI API.
- **Responsive workspace:** use the observatory and entry library on desktop or mobile.
- **Accessible alternatives:** navigate entries from a regular list instead of relying only on 3D node selection.

## Technology

| Area | Stack |
| --- | --- |
| Application | React 19, TypeScript |
| Routing and app framework | TanStack Start, TanStack Router |
| 3D visualisation | Three.js, React Three Fiber, Drei |
| UI | Tailwind CSS, Radix UI, Lucide |
| Testing | Vitest, Testing Library |
| Tooling and CI | Bun, Vite, GitHub Actions |

## Architecture

The app separates domain rules from browser persistence and visual presentation:

~~~mermaid
flowchart LR
  Routes[TanStack routes] --> UI[React workspace]
  UI --> Model[Atlas domain model]
  UI --> Graph[Three.js graph]
  Model --> Storage[Versioned localStorage]
  Backup[JSON backup controls] --> Model
  Model --> Tests[Vitest tests]
~~~

Read the [architecture guide](docs/ARCHITECTURE.md) for module responsibilities, data validation, persistence boundaries, and rendering decisions.

## Run locally

Requirements: [Bun](https://bun.sh/) and Git.

~~~bash
git clone https://github.com/alwinsd97-wq/idea-atlas.git
cd idea-atlas
bun install
bun run dev
~~~

Open the local URL printed by Vite.

To review the production SPA without any deployment, run `bun run build` followed by `node scripts/preview-static.cjs` and open the printed localhost URL. This serves only the prebuilt client files and supports direct atlas routes.

## Quality checks

~~~bash
bun run test -- --maxWorkers=2
bun run build
bun run lint
~~~

The browser smoke test runs in GitHub Actions with Playwright and Chromium. It covers entry creation, evidence attachment, search, refresh persistence, JSON backup export/import, and snapshot creation.

GitHub Actions runs ESLint, the automated test suite, and the production build on pushes to `main` or `fix/**` branches and on pull requests targeting `main`.

## Data, privacy, and backups

IdeaAtlas stores workspace data in the browser under the versioned ideaatlas.v1 local-storage key. No account, cloud database, or external API is required. The app does not intentionally transmit workspace content.

This is local storage, not an encrypted vault: anyone with access to the same browser profile may be able to access its data. Clearing browser data or switching devices does not migrate the workspace automatically.

Use **Workspace settings → Backup & portability** to export a JSON backup. Import validates the data before replacing the current atlas. Keep a separate copy of important backups.

See [SECURITY.md](SECURITY.md) for security reporting guidance.

## Contributing

Bug reports, ideas, and pull requests are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md) and the pull request checklist.

## Portfolio notes

The [IdeaAtlas case study](docs/PORTFOLIO_CASE_STUDY.md) explains the product problem, technical decisions, trade-offs, and the engineering skills demonstrated by the project.

## Open-source credits

IdeaAtlas is released under the MIT License. It is built with open-source projects including [Three.js](https://threejs.org/), [React Three Fiber](https://r3f.docs.pmnd.rs/), and [Drei](https://github.com/pmndrs/drei). Their respective licences and notices remain with those projects and their packages.

---

Made for curious minds.
