---
id: T-0430
title: Live reduced motion in Timing, Fusion, Ratio and ColourPick
kind: feature
status: ready
chapter: all
size: M
model: sonnet
depends: [T-0429]
files: [src/game/minigames/timing/TimingRingGame.ts, src/game/minigames/timing/TimingRingGame.test.ts, src/game/minigames/fusion/FusionGame.ts, src/game/minigames/fusion/FusionGame.test.ts, src/game/minigames/ratio/RatioMixerGame.ts, src/game/minigames/ratio/RatioMixerGame.test.ts, src/game/minigames/colourpick/ColourPickGame.ts, src/game/minigames/colourpick/ColourPickGame.test.ts]
---

## Goal

Override `onReducedMotionChange` so turning reduced motion ON stops or snaps running tweens. Turning it OFF does not restart them. One test per game flips the registry key and checks the motion state. three-disposal-reviewer runs after.

Do NOT run Prettier outside these files. No dependency changes. Run `corepack pnpm gate`.

## Acceptance

- New tests fail first, then pass. Gate exits 0.
