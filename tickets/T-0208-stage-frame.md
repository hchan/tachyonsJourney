---
id: T-0208
title: Stage frame for playfield overlays
kind: code
status: ready
chapter: none
parent: none
size: M
model: sonnet
depends: [T-0205]
files: [src/game/ui/stageFrame.ts, src/game/minigames/MiniGameScene.ts, src/game/minigames/zone/ZoneBandGame.ts, src/game/minigames/dodge/DodgeGame.ts, src/game/minigames/colourpick/ColourPickGame.ts, src/game/minigames/PlaceholderMiniGame.ts, src/game/minigames/attemptPanel.ts]
---
## Goal
MUST-HAVE (owner, 2026-11-30): the game supports many resolutions, up to 1440p (2560x1440) and beyond. Plan: Opus, 2026-11-30 (fixed 1280x720 design space, FIT, higher internal render scale).

Overlays are added to #game, which fills the window, so on a phone (390x219 canvas) or ultrawide the HUD lands in the letterbox. Add a `#stage-frame` element that tracks the Phaser canvas box (same rect logic as ThreeHost.sync) and mount playfield overlays inside it. Pause, settings and confirm dialogs stay viewport-fixed. Remove listeners and the node on shutdown. Test with the fake DOM.

## Acceptance
- [ ] `corepack pnpm gate` green; no behaviour change at 1280x720.
