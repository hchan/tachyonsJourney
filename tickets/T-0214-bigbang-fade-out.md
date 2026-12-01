---
id: T-0214
title: Big Bang ends with a fade, not a cut to dark
kind: code
status: ready
chapter: none
parent: none
size: S
model: sonnet
depends: []
files: [src/game/scenes/setpieces/BigBangScene.ts]
---
## Goal
The Big Bang set piece cuts to dark in one step at the end. CLAUDE.md: fade instead of cutting, at most 3 flashes per second, no large saturated red flash. Fade out over about 600-900 ms with a time-based tween (camera fade or overlay alpha tween); with prefers-reduced-motion or the in-game reduced-motion setting, use a short plain fade (~300 ms) with no flash. Remove the tween/timer on shutdown. Positions use DESIGN_WIDTH/HEIGHT from src/core/design.ts (T-0205); keep the render-scale camera zoom (T-0206) intact: do not reset the main camera zoom.

## Acceptance
- [ ] A source or unit test that the end uses a fade of >= 300 ms; `corepack pnpm gate` green.
