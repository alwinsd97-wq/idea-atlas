# IdeaAtlas contributor guidance

## Product constraints
- Keep IdeaAtlas open-source, local-first, and usable without accounts, paid APIs, credit-based builders, or proprietary runtime services.
- Make changes in this repository; do not route implementation through hosted app builders.
- Preserve existing user data and backup compatibility. Any data-model change must include migration or backwards-compatible parsing and tests.
- Clearly distinguish sourced facts, documented claims, hypotheses, and generated suggestions. Never present a scenario simulation as a prediction or as a real AGI simulation.

## Architecture
- Keep domain rules in src/features/atlas/model.ts and other pure modules; test them without a WebGL context.
- Keep browser persistence in use-atlas.ts, scene rendering in Graph.tsx, and workspace UI in AtlasApp.tsx.
- The immersive graph uses React Three Fiber and Drei. Keep ordinary controls and panels in the DOM.
- The 2D and radial graph layouts use SVG and must remain keyboard accessible.
- Keep search, filters, and graph layout in TanStack route search state when they represent navigable workspace state.

## Performance and accessibility
- Keep the 3D device-pixel-ratio cap and avoid expensive per-frame React state updates.
- Respect prefers-reduced-motion; keep a usable 2D alternative for users or devices without WebGL.
- Provide keyboard interaction, visible focus styles, accessible labels, and responsive layouts.
- Prefer deterministic, testable algorithms and avoid adding dependencies unless they provide clear value.

## Verification
- Run bun run lint, bun run test -- --maxWorkers=2, and bun run build for implementation changes.
- Update the roadmap and architecture docs when a milestone changes.
- Keep pull requests small enough to review and include the checks that were run.
