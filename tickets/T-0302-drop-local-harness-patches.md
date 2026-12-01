---
id: T-0302
title: Mini-game tests drop their local harness patches
kind: test
status: draft
chapter: none
parent: none
size: S
model: sonnet
depends: [T-0277, T-0296, T-0297]
files: [src/game/minigames/fusion/FusionGame.test.ts, src/game/minigames/timing/TimingRingGame.test.ts, src/game/minigames/ratio/RatioMixerGame.test.ts, src/game/minigames/colour/ColourPickGame.test.ts]
---
## Goal
T-0288 added the fakes these tests patched in by hand. Remove the local patches and use the harness. Find the real ColourPick test path.

## Acceptance
- [ ] No behaviour change; `corepack pnpm gate` exits 0.
