---
id: T-1921
title: "You did it!" does not cover the flag in the chapter 3 climb
kind: bug
status: ready
chapter: ch03
parent: none
priority: low
size: S
model: sonnet
depends: [T-1901]
files: [src/game/ui/WinMoment.ts, src/game/ui/WinMoment.test.ts, src/game/minigames/platformer/PlatformerGame.ts, src/game/minigames/platformer/PlatformerGame.test.ts]
---

## Goal

Seen in T-1901's screenshots. On winning `ch03.game` at 640x360, the "You did it!" line covers the flag the child has just reached. The toast keeps clear of words and buttons only; it does not know about canvas art.

## Acceptance

- [ ] Reproduce it first in headless Chrome and note the text sizes it happens at.
- [ ] At 640x360 and 900x506, at every text size, the line covers neither the flag nor the hero on winning `ch03.game`, and still covers no words or usable buttons. If there is no such place at some size, keep today's place and report it.
- [ ] `ch08`'s climb is no worse, and the other games' toasts do not move.
- [ ] A test that fails without the change. Gate green.

## Notes / DO NOT

- Let the game name the area to avoid; do not teach the toast about the platform game.
- DO NOT move the ledges or change any wording.
