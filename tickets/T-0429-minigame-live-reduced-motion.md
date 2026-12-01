---
id: T-0429
title: Live reduced-motion hook in the mini-game base class
kind: feature
status: ready
chapter: none
size: S
model: sonnet
depends: []
files: [src/game/minigames/MiniGameScene.ts, src/game/minigames/MiniGameScene.test.ts]
---

## Goal

In `init`, listen for registry changes to `reducedMotion`. The listener updates `miniInit.reducedMotion` (saved setting OR registry) and calls a new `protected onReducedMotionChange(on: boolean)`, a no-op by default. Remove the listener on shutdown. Owner default (2026-12-01): turning reduced motion OFF mid-game does not restart motion until the next attempt. Tests: setting the key mid-scene calls the hook once and updates miniInit; no listener remains after shutdown.

Do NOT run Prettier outside these files. No dependency changes. Run `corepack pnpm gate`.

## Acceptance

- New tests fail first, then pass. Gate exits 0.
