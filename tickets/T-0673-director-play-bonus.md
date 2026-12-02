---
id: T-0673
title: Director.playBonus starts an unlocked bonus game and returns to Explore
kind: feature
status: draft
chapter: none
parent: T-0448
priority: high
size: S
model: sonnet
depends: [T-0671, T-0672]
files: [src/game/Director.ts, src/game/Director.test.ts]
---
## Goal
Add `playBonus(miniGameId: string): boolean`. Find the chapter whose `extraMiniGames` contains the id. Return false and start nothing in these cases:
- the id is unknown
- the chapter is a placeholder
- the chapter is not in `this.save.completedChapters`
- a `minigame` step names the id

Otherwise set `replay = null` and `announced = null`, then call `play(chapter, { kind: 'minigame', miniGameId }, 0, done)`. When `done` runs, stop the scene and call `runner.start(SceneKey.Title, { reopen: 'explore' })`. Give `exitToTitle` an optional `data` parameter for this. The save is never written. Write the unlock check inline; do not import `core/bonusGames`.
## Acceptance
- [ ] Tests written first:
  - a locked id returns false and the runner gets no calls
  - an unlocked id starts `SceneKey.Kitchen` with `init.spec.id === 'ch02.kitchen'`
  - `onFinish` with won and with skipped both start Title with `{ reopen: 'explore' }`
  - storage is never written
  - for every fixture game, the inline unlock check gives the same answer as `bonusGames()`
- [ ] Shared file: `Director.ts`. No other agent may hold it.
- [ ] `corepack pnpm gate` exits 0, including the entry chunk budget.
