---
id: T-0397
title: Mini-game text follows the Text size setting (part A)
kind: code
status: ready
chapter: none
size: S
model: sonnet
depends: []
files:
  - src/game/minigames/attemptPanel.ts
  - src/game/minigames/PlaceholderMiniGame.ts
  - src/game/minigames/platformer/PlatformerGame.ts
  - src/game/minigames/fusion/FusionGame.ts
  - src/game/minigames/zone/ZoneBandGame.ts
  - src/game/minigames/textScale.test.ts
---

## Goal

Text size changes the root font size, so only `rem` text (via `uiFont()` in `src/core/uiScale.ts`) grows. Mini-game DOM text uses fixed `px`, so Text size never reaches the mini-games. Replace fixed `font:NNpx` / `font-size:NNpx` in these files with `uiFont()` sizes of about the same base size. Keep `max-height` and scrolling so Huge text does not overflow (the T-0196 Settings lesson).

New `textScale.test.ts`: reads each listed source file and fails on `/font(-size)?:\s*\d+px/`. Keep the list in one array so part B (T-0398) can add files. Canvas-only Phaser text sizes are out of scope; note any you find.

Do NOT run Prettier on files outside this list.

## Acceptance

- The new test fails first, then passes. The attempt-panel tests still pass at Huge text, and the panel still scrolls.
- `corepack pnpm gate` exits 0.
