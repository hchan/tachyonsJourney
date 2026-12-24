---
id: T-1830
title: The game's own words no longer show through the Try again panel
kind: bug
status: ready
chapter: all
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1818]
files: [src/game/minigames/attemptPanel.ts, src/game/minigames/attemptPanel.test.ts]
---
## Goal
The attempt panel's backing is 85% opaque, so the game's instructions show faintly behind the hint and the two sets of words run into each other. Seen in the T-1818 screenshots of `ch01.spin`, at normal and largest text. Make the backing solid enough that no words can be made out behind it. Keep the same dark blue.

## Acceptance
- [ ] Screenshots of `ch01.spin` and the barcode game after a second miss, normal and largest text, 1280x720 and 1024x768: only the panel's own words can be read inside it.
- [ ] A test that pins the backing. Gate green.

## Notes / DO NOT
- DO NOT change the panel's size, place or wording.
