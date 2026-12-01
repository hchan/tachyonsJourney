---
id: T-0132
title: Title text "Tachyon's Journey" renders far too small (about 10px) in the browser
kind: bug
status: review
chapter: none
parent: T-0070
size: S
model: sonnet
depends: []
files: [src/game/scenes/TitleScene.ts, src/game/scenes/TitleScene.test.ts]
---
## Goal
In the headless-Chrome screenshot at 1280x720 the game title is a tiny yellow line near the planet centre, with the buttons much larger. Make the title the largest text on the screen, readable for ages 9-13, and keep readable text as DOM text (CLAUDE.md). Check the font loads (Stoney Billy has an UNKNOWN licence, so do not add a new font file; use a system/web-safe stack).

## Acceptance
- [ ] A test that the title element has a font size of at least 48px at the 1280x720 design size, failing before.
- [ ] `corepack pnpm gate` exit 0.
- [ ] Human check: screenshot or `corepack pnpm dev`.
