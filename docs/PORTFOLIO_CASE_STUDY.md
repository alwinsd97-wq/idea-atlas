# IdeaAtlas — Portfolio case study

## One-line summary

A local-first visual knowledge workspace that turns disconnected notes into an explorable 3D network of ideas.

## The problem

Traditional note collections make it easy to store information but harder to notice relationships between ideas. Folders and tags provide structure, yet they often hide the connections that emerge across topics.

## The approach

IdeaAtlas treats knowledge as a network. A user captures an idea, discovery, or project, then links it to related entries. The workspace presents the same collection as searchable cards, connected detail views, and an interactive 3D atlas.

The product is deliberately local-first: a new user can explore the demo immediately, and personal entries remain in the current browser without account setup or an external API.

## Product capabilities

- Capture, edit, and delete ideas, discoveries, and projects.
- Connect entries through undirected relationships and navigate between neighbours.
- Explore the collection in a 3D graph with orbit, zoom, pan, focus, pause, and reset controls.
- Search titles, notes, and tags; filter by type and tag.
- Preserve search and filter state in route query parameters.
- Separate demo content from personal entries and clear demo content without deleting personal work.
- Export and restore portable JSON backups with validation and workspace size limits.
- Adapt the interface to desktop and mobile layouts.

## Engineering decisions

**Testable domain logic.** Entry and relationship rules live in a framework-independent TypeScript module. This makes validation, filtering, and graph-neighbour behaviour testable without mounting React or WebGL.

**Defensive restore path.** Imported data is treated as untrusted input. The parser validates record shapes, field lengths, identifiers, tags, relationship endpoints, duplicate links, and collection limits before data can replace the current workspace.

**Graceful rendering.** The 3D scene is lazy-loaded, pixel ratio is capped, and reduced-motion preferences are respected. A text-based entry list remains available as an alternative to selecting graph nodes.

**Explicit privacy boundary.** The first release has no account system, cloud sync, or analytics dependency. The trade-off is that browser data is not automatically available on another device; JSON backup and restore address portability.

## Technology

- React 19 and TypeScript
- TanStack Start and TanStack Router
- Three.js, React Three Fiber, and Drei
- Tailwind CSS and Radix UI components
- Vitest and Testing Library
- Bun and GitHub Actions

## What this project demonstrates

- Building a complete interactive product rather than a static landing page.
- Modelling graph relationships and keeping domain rules independent from UI code.
- Integrating WebGL into a responsive React application.
- Designing import validation and local data portability.
- Documenting architecture, privacy boundaries, and contribution workflows.
- Automating repeatable test and production-build checks.

## Portfolio description

> I built IdeaAtlas, a local-first knowledge mapping app that lets people capture ideas and connect them in an interactive 3D graph. I designed the data model and validation layer, integrated a Three.js graph into a React application, implemented browser persistence and portable backups, and added automated tests and GitHub Actions CI. The project explores how spatial interfaces can make relationships between information easier to discover without requiring accounts or cloud services.

## Known trade-offs

- Data is stored per browser profile and is not synchronized across devices.
- The graph layout is deterministic and exploratory, not a semantic or AI-generated clustering algorithm.
- No claims are made about production-scale load testing; the import parser currently enforces explicit workspace limits.
