---
id: T-1690
title: Return focus to "Watch the trailer" when the pause menu exits the trailer
kind: bug
status: ready
chapter: none
parent: T-0058
priority: low
size: S
model: sonnet
depends: [T-1691]
files: [src/game/Director.ts, src/game/Director.trailer.test.ts]
---
## Goal
The code review of T-1687 found that during the trailer, the pause menu's "Exit to title" calls `director.exitToTitle()` with no data (src/game/shell.ts:177). Focus then lands on Continue, not on the trailer button. Skip and the end of the trailer already pass `{ focus: 'trailer' }`.

In `Director.exitToTitle`: when no data is passed and the running scene is `SceneKey.Trailer`, use `{ focus: 'trailer' }`. Leave every other exit unchanged.

## Acceptance
- [ ] Fails-first: a new case in Director.trailer.test.ts shows that `playTrailer()` followed by `exitToTitle()` starts the Title with `focus: 'trailer'`. It fails before the change.
- [ ] A chapter, a bonus or the Explore path followed by `exitToTitle()` still starts the Title without `focus`.
- [ ] Whole-folder vitest for src/game, `corepack pnpm test`, typecheck and lint all pass. Headless only.
