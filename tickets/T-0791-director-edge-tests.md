---
id: T-0791
title: Director edge-case tests for skip, exit mid-replay and stale step index
kind: task
status: ready
chapter: none
parent: none
priority: high
size: S
model: sonnet
depends: []
files: [src/game/Director.test.ts]
---
## Goal
Director.test covers `skipped` only for `playBonus`. Pin down the main-flow edge cases.
## Acceptance
- [ ] A main-flow mini-game finishing `skipped` moves on and adds the chapter to `completedChapters`.
- [ ] `exitToTitle` part-way through `replayChapter`, then `begin()`, opens the saved position or ending, not the replay.
- [ ] `replayChapter` into a later chapter (ch11) ignores a stale `onDone` from the scene before it.
- [ ] `pause()` then `replayChapter` leaves `paused` false.
- [ ] A stored `stepIndex` past the end of its chapter makes `begin()` open the next chapter at step 0.
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
Do not edit Director.ts. If a case fails, mark it `it.fails` and file a `T-new` bug for Director.ts.
