---
id: T-0540
title: Shrink the entry chunk - lazy-load the fact book from TitleScene
kind: perf
status: ready
chapter: none
size: S
model: sonnet
priority: normal
depends: [T-0531]
files: [src/game/scenes/TitleScene.ts, src/game/scenes/TitleScene.test.ts]
---

## Goal

T-0531's build showed Vite's warning: `src/game/ui/FactBookPanel.ts` is dynamically imported by `shell.ts` but statically imported by `TitleScene.ts` (line 14, used at about line 308 in the panel-opener map), so it stays in the entry chunk. Make TitleScene open the fact book via `import('../ui/FactBookPanel')` the same way it already lazy-loads `ExplorePanel` (about line 246): `.then(...).catch(...)` with a calm fallback, no double-open if pressed twice while loading, and nothing opens after the scene shuts down (per-run token). Keep the type-only import. Do not touch `shell.ts` or `size-check.ts`. Do NOT run Prettier outside these files.

## Acceptance

- [ ] `corepack pnpm build` no longer prints the FactBookPanel dynamic/static import warning; report entry gzip before/after from `node tools/ci/size-check.ts`.
- [ ] Test (fails first): opening the fact book awaits the lazy import and a shutdown before it resolves opens nothing.
- [ ] `corepack pnpm gate` exits 0.
