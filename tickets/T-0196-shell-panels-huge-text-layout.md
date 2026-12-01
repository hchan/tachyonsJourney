---
id: T-0196
title: Pause and Settings panels break at Huge text and stay on screen after Done
kind: bug
status: ready
chapter: all
parent: none
size: S
model: sonnet
depends: []
files: [src/game/shell.ts, src/game/shell.test.ts, index.html]
---
## Goal
Headless playthrough 2026-11-30 (evidence in ~/.scratch/qa/full/010-settings-huge.png and 011-after-settings-closed.png), 1280x720, Huge text:
1. The Resume / Settings / Exit to title buttons are squeezed into one row at the left and the Settings panel is unstyled. Done sits at y~957-983, below the 720 px viewport, so a pointer cannot reach it.
2. After Done, the pause buttons stay on screen at the bottom-left over the dialogue text; "Exit to title" and "Yes, go back" are covered and not hittable.
Make the pause and settings panels proper overlays (fixed, centred, max-height with scroll, above the dialogue box), laid out as a column, and remove the pause buttons when Settings closes or Resume is chosen. Keep focus handling, Escape to close, and high-contrast styling.

## Acceptance
- [ ] Tests (fake DOM): panels get overlay styles; closing Settings leaves no stray pause buttons; destroy removes all nodes.
- [ ] Browser check with ~/.scratch/cdp-playthrough.mjs (own headless Chrome, --mute-audio, port 0): at Huge text every button is inside the viewport and clickable by pointer.
- [ ] gate green.
