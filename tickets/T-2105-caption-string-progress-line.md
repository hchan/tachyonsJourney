---
id: T-2105
title: The sound caption covers the middle of the string game's progress line at 1280x720
kind: bug
status: ready
chapter: ch12
parent: T-1933
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/string/StringGame.ts, src/game/minigames/string/StringGame.test.ts]
---
## Goal
In the chapter 12 string game at 1280x720 with normal text, the sound caption ("Soft string note",
box 574,12 to 706,39 in CSS px) lies over the progress line (y 16 to 24) while it shows. Seen while
building T-2098, which only changes the squeezed window.

## Acceptance
- [ ] Pictures at 1280x720, normal text, with the caption showing: it does not cover the progress line.
- [ ] The caption stays clear of Menu, Hint, Keep going, the mission words and both friends.

## Notes / DO NOT

- `.sound-caption` is shared by every scene; prefer a rule local to the string game.
