---
id: T-0492
title: Ending screen - "Try another ending" button and endings-found list
kind: feature
status: dropped
chapter: ch12
parent: T-0441
size: S
model: sonnet
priority: high
depends: [T-0445]
files: [src/game/scenes/EndingScene.ts, src/game/scenes/EndingScene.test.ts]
---

## Goal

T-0445 added `Director.tryAnotherEnding()` and `endingsFound`, but nothing calls them yet. Add a "Try another ending" button to the ending screen (reaching `Director.tryAnotherEnding()` through the same Director lookup the Title uses) and show `EndingsFoundList`. DOM text, no game over, listeners and nodes removed on shutdown. May need `src/main.ts` or the Title wiring; list the real files when dispatching.

## Acceptance

- [ ] a test fails first: the button calls `tryAnotherEnding()` once and the list shows found endings
- [ ] `corepack pnpm gate` exits 0

Dropped: superseded by T-0446.
