---
id: T-0287
title: RatioMixer controls sit above the shared miss panel
kind: bug
status: ready
chapter: ch09
parent: none
size: S
model: sonnet
depends: []
files: [src/game/minigames/ratio/RatioMixerGame.ts, src/game/minigames/ratio/RatioMixerGame.test.ts]
---
## Goal
T-0253 builder: the shared miss panel is bottom:0 and covers RatioMixer's bottom-anchored controls. Move the controls up (or hide them while the panel shows) so Retry and the controls never overlap, at 1280x720, 844x390 and 2560x1440. Then restore a natural status text.

## Acceptance
- [ ] Test asserts the controls are hidden or offset while the panel is open.
- [ ] `corepack pnpm gate` exits 0.
