---
id: T-1650
title: Re-land the UI-HELPERS.md refresh with a path that resolves
kind: docs
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [docs/UI-HELPERS.md]
---
## Goal
Re-land of T-1648, which was reverted: `src/game/uiHelpersDoc.test.ts` failed because the doc names a bare `winSparkle.ts` (particleTexture users), and that file is not under `src/game/ui` or `src/game`. Bring the doc over from the good commit with `git checkout <sha> -- docs/UI-HELPERS.md` (sha is in the dispatch brief), then write `src/game/minigames/winSparkle.ts` as the full path. Do not merge master or revert the revert.

## Acceptance
- Run `corepack pnpm exec vitest run src/game/uiHelpersDoc.test.ts` and the whole `src/game` doc tests (`vitest run src/game/*Doc*.test.ts`); all green. Typecheck and lint green. Only docs/UI-HELPERS.md changes.
