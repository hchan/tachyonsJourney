---
id: T-0566
title: Guard the after-game story beats of ch09, ch11 and ch12
kind: task
status: ready
chapter: all
parent: T-0466
priority: normal
size: S
model: sonnet
depends: []
files: [src/story/chapters/ch09-ch12-outro.test.ts]
---
## Goal
ch01-ch08 have outro tests and ch09/ch11/ch12 do not. Assert that a non-empty story beat follows each mini-game: `ch09.after`, `ch11.beyond`, and `ch12.reunion` after the wormhole.
## Acceptance
- [ ] The test fails if `ch11.beyond` is removed from the steps (local mutation).
- [ ] `corepack pnpm gate` exits 0.
