---
id: T-0206
title: Render-scale plugin for crisp Phaser at high resolution
kind: code
status: ready
chapter: none
parent: none
size: M
model: sonnet
depends: [T-0205]
files: [src/core/renderScale.ts, pure) + test, src/game/renderScale.ts, src/main.ts]
---
## Goal
MUST-HAVE (owner, 2026-11-30): the game supports many resolutions, up to 1440p (2560x1440) and beyond. Plan: Opus, 2026-11-30 (fixed 1280x720 design space, FIT, higher internal render scale).

Phaser 4.2.1 has no resolution option; in FIT mode the buffer equals gameSize (1280x720) and is CSS-stretched, so it is soft at 1440p. Keep the 1280x720 design space and FIT. Pure `computeRenderScale({displayWidth, dpr, cap, pixelBudget})`: k = clamp(displayWidth/1280 * dpr, 1, cap) rounded up to the next 0.25, also limited so 1280k*720k <= pixelBudget (default 2560x1440 pixels, ~3.7M). Global scene plugin: on each scene start and on scale `resize`, call `game.scale.setGameSize(1280k, 720k)` (only when k changed; no loops) and `cameras.main.setZoom(k).centerOn(640,360)`. Phaser stays in FIT mode. Unit-test the maths for 1280x720@1, 1920x1080@1, 2560x1440@1 and @2, 3840x2160@1, 390x844@3.

## Acceptance
- [ ] `corepack pnpm gate` green; no behaviour change at 1280x720.
