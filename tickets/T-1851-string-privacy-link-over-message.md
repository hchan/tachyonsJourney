---
id: T-1851
title: The Privacy link covers the end of the string game's message at 200% zoom
kind: bug
status: ready
chapter: ch12
parent: none
priority: low
size: S
model: sonnet
depends: [T-1821, T-1850, T-1853]
files: [src/game/minigames/string/StringGame.ts, src/game/minigames/string/StringGame.test.ts]
---
## Goal
Found while building T-1821. In `ch12.game` at a 640x360 window (device scale 2) with Text size large or huge, once the tugs are over the text block reaches the bottom of the screen and the Privacy link (`#privacy-link`) covers the last words of the newest message. The same happens without T-1821. At largest text the block scrolls and already ends above the link.

## Acceptance
- [ ] Screenshots at 640x360, device scale 2, text large and huge, after the tugs: no words are under the Privacy link.
- [ ] A test that fails without the change.
- [ ] 1280x720 and 1024x768 look the same as before at every text size.

## Notes / DO NOT
- DO NOT shrink the text below the player's chosen size.
