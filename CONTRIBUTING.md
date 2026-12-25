# Contributing to IdeaAtlas

Thanks for helping make IdeaAtlas better.

## Before you start

- Check existing issues and discussions before opening a duplicate.
- For large changes, open an issue first so the scope can be discussed.
- Keep the app local-first: user notes must not leave the browser unless a feature explicitly explains and obtains consent for that behaviour.
- Keep core graph and data-model behaviour testable without a browser or network.

## Development

1. Fork the repository and create a focused branch.
2. Install dependencies with `bun install`.
3. Start the app with `bun run dev`.
4. Add or update tests for behaviour changes.
5. Run `bun run test -- --maxWorkers=2`, `bun run build`, and `bun run lint`.
6. Open a pull request describing the problem, approach, and verification.

## Pull request checklist

- [ ] The change solves one clearly described problem.
- [ ] Tests cover new or changed behaviour.
- [ ] No secrets, personal notes, or real user backups are included.
- [ ] Accessibility and reduced-motion behaviour are considered.
- [ ] Open-source notices and licences are preserved.
