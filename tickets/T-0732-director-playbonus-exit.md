---
id: T-0732
title: Director.playBonus ends through exitToTitle, typed Title data, bonus stepIndex
kind: fix
status: ready
chapter: none
parent: T-0448
priority: high
size: S
model: sonnet
depends: [T-0673]
files: [src/game/Director.ts, src/game/Director.test.ts]
---
## Goal
The code review of T-0673 (da69bd9) found that `playBonus` restarts the Title scene by hand (`src/game/Director.ts` about lines 278-284). That skips what `exitToTitle` does: it emits no `{ kind: 'title' }` flow event, doesn't bump `token` (so a second `onFinish` restarts Title again), and leaves `announced`, `replay` and `isPaused` stale.
1. Make the bonus finish callback `() => this.exitToTitle({ reopen: 'explore' })`.
2. Replace `exitToTitle(data?: object)` with a named exported type `TitleSceneData = { reopen?: 'explore' }`.
3. Bonus runs must not pretend to be step 0. Pass `stepIndex: -1` (or a `bonus: true` flag, whichever matches the existing scene-data type) and document it in a JSDoc line.
## Acceptance
- [ ] Tests (fail first): after a bonus game finishes, a listener receives `{ kind: 'title' }`; a second `onFinish` call does not start Title again; the next `play` of that chapter announces it.
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
Director.ts is a shared single-writer file. T-0675 (TitleScene) depends on this ticket for the `TitleSceneData` type. No Prettier outside these files.
