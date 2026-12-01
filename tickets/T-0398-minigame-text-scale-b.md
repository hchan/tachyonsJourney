---
id: T-0398
title: Mini-game text follows the Text size setting (part B)
kind: code
status: ready
chapter: none
size: S
model: sonnet
depends: [T-0397]
files:
  - src/game/minigames/ratio/RatioMixerGame.ts
  - src/game/minigames/timing/TimingRingGame.ts
  - src/game/minigames/colourpick/ColourPickGame.ts
  - src/game/minigames/dodge/DodgeGame.ts
  - src/game/minigames/string/StringGame.ts
  - src/game/minigames/textScale.test.ts
---

## Goal

Same as T-0397 for the remaining mini-games: replace fixed `px` font sizes in DOM text with `uiFont()`, and add these files to the array in `textScale.test.ts`. Keep scrolling and `max-height` at Huge text. Do NOT run Prettier on files outside this list.

## Acceptance

- The test, with these files added, fails first, then passes.
- `corepack pnpm gate` exits 0.
