---
id: T-0552
title: Keep story data in its own chunk so the entry budget has headroom
kind: perf
status: ready
chapter: none
size: S
model: sonnet
priority: normal
depends: [T-0540]
files: [vite.config.ts, tools/ci/size-check.ts, tools/ci/size-check.test.ts, docs/TESTING.md]
---

## Goal

After T-0540 made the fact book lazy, Rolldown merged the shared `chapters-*.js` chunk (story data, ~39.5 kB raw) into the entry, so the entry went from 30.7 to 43.2 kB gzip (budget 44.72 kB) while total startup bytes stayed about the same. Configure a code-splitting group in `vite.config.ts` (Vite 7 / Rolldown `build.rollupOptions.output` advanced chunks or manualChunks, whichever this Vite version supports — check node_modules) so `src/story/**` builds into its own `story-*.js` chunk loaded at startup. Teach `size-check.ts` that this chunk is startup-critical (its own budget = measurement + 5%, dated comment, like T-0531) and add a test. One line in `docs/TESTING.md`. Shared file `vite.config.ts`: you alone own it. No dependency changes. Do NOT run Prettier outside these files.

## Acceptance

- [ ] Build output has a separate story chunk; report entry and story chunk gzip before/after; entry back under ~32 kB gzip.
- [ ] Test (fails first): size-check treats the story chunk with its own budget.
- [ ] `corepack pnpm gate` exits 0.
