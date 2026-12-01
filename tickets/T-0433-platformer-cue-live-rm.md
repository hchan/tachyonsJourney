---
id: T-0433
title: Platformer: live reduced motion and a non-colour goal
kind: feature
status: ready
chapter: all
size: S
model: sonnet
depends: [T-0429]
files: [src/game/minigames/platformer/PlatformerGame.ts, src/game/minigames/platformer/PlatformerGame.test.ts]
---

## Goal

The goal platform is shown only by colour (about line 233). Add a flag or star shape and name it in the DOM how-to text. Override `onReducedMotionChange`. Tests: goal marker and live toggle.

Do NOT run Prettier outside these files. No dependency changes. Run `corepack pnpm gate`.

## Acceptance

- New tests fail first, then pass. Gate exits 0.
