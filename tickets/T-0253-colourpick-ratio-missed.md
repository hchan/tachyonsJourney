---
id: T-0253
title: ColourPick and RatioMixer use missed(); ColourPick scrolls
kind: feature
status: draft
chapter: none
size: S
model: sonnet
depends: [T-0255]
files: [src/game/minigames/colourpick/ColourPickGame.ts, src/game/minigames/colourpick/ColourPickGame.test.ts, src/game/minigames/ratio/RatioMixerGame.ts, src/game/minigames/ratio/RatioMixerGame.test.ts]
---

## Goal
As T-0130 for ColourPick and RatioMixer: remove own retry/skip DOM, call missed(), dynamic hint in the status line; RatioMixer finally shows a visible retry path. Also (from T-0249) the ColourPick root has overflow:auto with pointer-events:none so it cannot scroll at 844x390; put scrolling on a child that takes pointer events. Verify exact paths first. Mini-games never call the Director; keep mountOverlay.

## Acceptance
- [ ] Forced miss shows the shared panel; two misses show Skip (fail today).
- [ ] Scrolling element has pointer-events auto. Gate green.
