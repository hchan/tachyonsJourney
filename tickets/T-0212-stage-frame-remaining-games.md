---
id: T-0212
title: Mount Fusion, RatioMixer and TimingRing overlays in the stage frame
kind: code
status: ready
chapter: none
parent: T-0208
size: S
model: sonnet
depends: [T-0208]
files: [src/game/minigames/fusion/FusionGame.ts, src/game/minigames/ratio/RatioMixerGame.ts, src/game/minigames/timing/TimingRingGame.ts]
---
## Goal
These three games still append DOM overlays directly to #game, so on phones and ultrawide the HUD lands in the letterbox. Use `mountOverlay` from MiniGameScene (added in T-0208) like the other games. MUST-HAVE: many resolutions up to 1440p.

## Acceptance
- [ ] No `appendChild` to #game left in these three; `corepack pnpm gate` green.
