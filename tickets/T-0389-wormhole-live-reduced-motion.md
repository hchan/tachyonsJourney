---
id: T-0389
title: WormholeScene follows a reduced-motion change made mid-scene
kind: code
status: ready
chapter: ch12
size: S
model: sonnet
depends: []
files:
  - src/game/scenes/setpieces/WormholeScene.ts
  - src/game/scenes/setpieces/WormholeScene.test.ts
---

## Goal

WormholeScene reads reduced motion only once, in `create()`. Follow the pattern in `src/game/scenes/StoryScene.ts`: listen for the registry's `changedata-reducedMotion`, and remove the listener on shutdown. If reduced motion is switched on mid-scene, the scene should hold the calm frame and use the short fade, with no swirl.

## Acceptance

- A test shows a registry change switches the scene into reduced mode. It fails before the change.
- A test shows the listener is gone after shutdown.
- `corepack pnpm gate` exits 0. Do NOT run Prettier on other files.
