---
id: T-1687
title: Director.playTrailer and a "Watch the trailer" button on the Title
kind: feature
status: ready
chapter: none
parent: T-0058
size: S
model: sonnet
priority: low
depends: [T-1686]
files: [src/game/Director.ts, src/game/Director.trailer.test.ts, src/game/scenes/TitleScene.ts, src/game/scenes/TitleScene.trailer.test.ts]
---
## Goal
Let a player start the trailer from the Title.

- Director.ts (single-writer): add `playTrailer(): boolean`, modelled on `playBonus()`. Bump the token, stop the running scene, and start `SceneKey.Trailer` with `{ reducedMotion, onDone }`. `onDone` (ignored if stale) returns to the Title with focus on the trailer button. It never reads or writes the save.
- TitleScene.ts: add optional `playTrailer?(): boolean` to the `TitleDirector` interface and a "Watch the trailer" DOM button. Follow the existing button pattern (44 px, keyboard, focus order). Fit it into the existing layout; read the layout comment about the button count.

## Acceptance
- [ ] Fails-first: the two new test files fail before the change.
- [ ] Tests: with a fake SceneRunner, `playTrailer` starts Trailer; the save stays byte-identical; a stale `onDone` is ignored; the end and Skip go back to Title. Clicking the Title button calls `director.playTrailer`.
- [ ] TitleScene.memory.test.ts and the existing Title and Director tests stay green. If a test pins the button count, STOP and report.
- [ ] Run whole-folder vitest, `corepack pnpm test`, typecheck and lint. Headless only.
