---
id: T-1687
title: Director.playTrailer and a "Watch the trailer" button on the Title
kind: feature
status: done
chapter: none
parent: T-0058
size: S
model: sonnet
priority: low
depends: [T-1686]
files: [src/game/Director.ts, src/game/Director.trailer.test.ts, src/game/scenes/TitleScene.ts, src/game/scenes/TitleScene.trailer.test.ts, docs/ARCHITECTURE.md]
---
## Goal
Let a player start the trailer from the Title.

- Director.ts (single-writer): add `playTrailer(): boolean`, modelled on `playBonus()`. Bump the token, stop the running scene, and start `SceneKey.Trailer` with `{ reducedMotion, onDone }`. `onDone` (ignored if stale) returns to the Title with focus on the trailer button. It never reads or writes the save.
- TitleScene.ts: add optional `playTrailer?(): boolean` to the `TitleDirector` interface and a "Watch the trailer" DOM button. Follow the existing button pattern (44 px, keyboard, focus order). Fit it into the existing layout; read the layout comment about the button count.
- docs/ARCHITECTURE.md: in the scene table, replace the TrailerScene cell "Nothing yet (the Title button is planned, T-1687)" with what starts it now (the Title's "Watch the trailer" button through `Director.playTrailer`). No "(planned" text may stay on a line naming T-1687, or `docs:planned` turns the gate red.

## Acceptance
- [ ] Fails-first: the two new test files fail before the change.
- [ ] Tests: with a fake SceneRunner, `playTrailer` starts Trailer; the save stays byte-identical; a stale `onDone` is ignored; the end and Skip go back to Title. Clicking the Title button calls `director.playTrailer`.
- [ ] TitleScene.memory.test.ts and the existing Title and Director tests stay green. If a test pins the button count, STOP and report.
- [ ] `node tools/ci/docs-planned.ts` passes with T-1687 treated as done (no "(planned" next to T-1687).
- [ ] Run whole-folder vitest, `corepack pnpm test`, typecheck and lint. Headless only.

## Landed
Reverted at landing (20e6d153) for the entry size budget; re-landed unchanged by T-1691 (55782303) with the budget re-measured.
