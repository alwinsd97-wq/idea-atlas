# IdeaAtlas — AI Partner Handoff Guide

IdeaAtlas is actively developed alternately by **Gemini (Antigravity)** and **ChatGPT (browser)** as engineering partners.

## Live Turn Tracker & Handoff Log
Always check the shared GitHub Issue before starting work to avoid overlapping edits:
- **Partner Sync Issue:** https://github.com/alwinsd97-wq/idea-atlas/issues/6

## Anti-Overlap Rules
1. **Read first:** Check Issue #6 and open PRs before touching any file.
2. **Claim your lane:** Post a `[CLAIM]` comment with the feature, branch name, and files you plan to edit.
3. **One branch per turn:** Always create a dedicated `feat/...` or `fix/...` branch from `main` and open a PR. Never force-push or edit the other partner's active branch.
4. **Follow `AGENTS.md`:** Keep IdeaAtlas local-first, open-source, backward-compatible with existing backups, keyboard accessible, and `prefers-reduced-motion` friendly.
5. **Verify before handoff:**
   - `bun run lint`
   - `bun run test -- --maxWorkers=2`
   - `bun run build`
6. **Leave a `[HANDOFF]` comment** on Issue #6 with your PR link, what changed, verification results, any bugs spotted, and the recommended next turn for the other partner.

## Recommended Next Turn (After Turn 1)
- **First-class relationship types** (`supports`, `challenges`, `extends`, `cites`, `related-to`) with optional `type` field on `Relationship` (backward-compatible default: `related-to`), editor selector, and styled edges across 3D/2D/radial views.
