---
id: T-1889
title: The "You did it!" line does not cover the game's words at 640x360 and the largest text size
kind: bug
status: ready
chapter: all
parent: none
priority: low
size: S
model: sonnet
depends: [T-1841, T-1875]
files: [src/game/ui/WinMoment.ts, src/game/ui/WinMoment.test.ts]
---
## Goal
Found while building T-1841, which puts "Keep going" in the top-left corner in small windows. At 640x360 and the largest text the screen is full, and the top-left corner used to be where the "You did it!" line went. It now takes the spot that covers the least, which is over words, for about two seconds. Seen in `ch01.game`, `ch06.game`, `ch08.fossils`, `ch09.game`, `ch11.game` and `ch12.game`.

## Acceptance
- [ ] At 640x360, largest text, the line is readable and covers no words that are needed, in the six games above. Checked by screenshot.
- [ ] It stays clear of "Keep going" and Menu.
- [ ] A test that fails without the change. Gate green.

## Notes / DO NOT
- DO NOT change any wording or move the buttons (T-1841).
- Hiding the line after "Keep going" is T-1875.
