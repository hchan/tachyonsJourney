---
id: T-0205
title: Design constants and scene coordinate fixes
kind: code
status: ready
chapter: none
parent: none
size: M
model: sonnet
depends: []
files: [src/core/design.ts, src/game/scenes/setpieces/BigBangScene.ts, src/game/scenes/PreloadScene.ts, src/game/minigames/zone/ZoneBandGame.ts, src/game/minigames/timing/TimingRingGame.ts, src/game/minigames/fusion/FusionGame.ts, src/game/minigames/ratio/RatioMixerGame.ts]
---
## Goal
MUST-HAVE (owner, 2026-11-30): the game supports many resolutions, up to 1440p (2560x1440) and beyond. Plan: Opus, 2026-11-30 (fixed 1280x720 design space, FIT, higher internal render scale).

Add `src/core/design.ts` exporting DESIGN_WIDTH=1280, DESIGN_HEIGHT=720. Replace `scale.width/height` and local W/H constants in the listed scenes with them, so scene layout stays in design coordinates when the game size changes (T-0206). Pointer input in ZoneBandGame must use `worldX/worldY`, not `x/y`, so it survives camera zoom. No behaviour change at 1280x720.

## Acceptance
- [ ] `corepack pnpm gate` green; no behaviour change at 1280x720.
