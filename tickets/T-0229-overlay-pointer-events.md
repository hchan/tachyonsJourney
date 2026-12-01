---
id: T-0229
title: Stage-frame overlays must not swallow canvas input
kind: code
status: ready
chapter: none
parent: T-0208
size: S
model: sonnet
depends: [T-0208, T-0212]
files: [src/game/minigames/MiniGameScene.ts, src/game/minigames/MiniGameScene.test.ts, src/game/minigames/zone/ZoneBandGame.ts, src/game/minigames/dodge/DodgeGame.ts, src/game/minigames/timing/TimingRingGame.ts, src/game/minigames/ratio/RatioMixerGame.ts, src/game/minigames/colourpick/ColourPickGame.ts, src/game/minigames/attemptPanel.ts]
---
## Goal
Code review blocker: `mountOverlay` (MiniGameScene.ts ~183) forces `pointer-events:auto` on every node. ZoneBand's full-canvas root (inset:0) then eats every pointerdown, so push-mode drag never starts; Dodge's bottom strip blocks pointer steering. Timing and Ratio work around it by resetting to none.
1. `mountOverlay` must not change pointer-events; children opt in (stageFrame.ts rule). Remove the Timing/Ratio workarounds. Interactive panels (attemptPanel, buttons) set `pointer-events:auto` on themselves.
2. ColourPick and attemptPanel: `overflow:auto; box-sizing:border-box` so they fit a ~390x219 frame.

## Acceptance
- [ ] Test: mountOverlay leaves pointer-events as the caller set it; ZoneBand and Dodge roots are `none`; attempt panel buttons are clickable (auto).
- [ ] `corepack pnpm gate` green.
