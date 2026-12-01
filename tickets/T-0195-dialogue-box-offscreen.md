---
id: T-0195
title: Dialogue box sits below the visible screen
kind: bug
status: review
chapter: all
parent: none
size: S
model: sonnet
depends: []
files: [src/game/ui/DialogueBox.ts, src/game/ui/DialogueBox.test.ts, index.html]
---
## Goal
Headless playthrough 2026-11-30: `.dialogue-box` has no positioning CSS. It is appended after the canvas in #game, about 720 px down, and the page clips it. Players see only stars; mouse and touch players cannot tap to advance. Position it as an overlay at the bottom of the screen (fixed or absolute inside #game, above the canvas, safe-area aware, readable background, respects the text-size and high-contrast settings; the high-contrast CSS in index.html uses `section`, `button`, `[role=dialog]` so check it still applies). Keep the aria-live behaviour and tap/Enter/Space to advance.

## Acceptance
- [ ] Test: the element gets a bottom-overlay style (position and z-index) and is still removed on destroy.
- [ ] Browser check with ~/.scratch/cdp-playthrough.mjs (own Chrome, --mute-audio, port 0): ch01 first beat screenshot shows the text on screen at 1280x720 and with Huge text.
- [ ] gate green.
