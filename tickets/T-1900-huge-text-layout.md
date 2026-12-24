---
id: T-1900
title: Huge text gets the large-text layout in the platformer, redshift and spin games
kind: bug
status: ready
chapter: all
parent: none
priority: normal
size: M
model: sonnet
files: [src/game/minigames/platformer/PlatformerGame.ts, src/game/minigames/platformer/PlatformerGame.test.ts, src/game/minigames/redshift/RedshiftGame.ts, src/game/minigames/redshift/RedshiftGame.test.ts, src/game/minigames/spinpair/SpinPairGame.ts, src/game/minigames/spinpair/SpinPairGame.test.ts]
---
## Goal
`PlatformerGame.ts`, `RedshiftGame.ts` and `SpinPairGame.ts` switch to their large-text layout when the text size is `large` or `max`, and leave out `huge`, the size between them. Found by reading the code while building T-1849. In a screenshot of `ch03.game` at huge text and 900x506 the words sit in a scroll box, cut off mid-line; the other two games were not looked at.

## Acceptance
- [ ] Screenshots of the three games at huge text (640x360, 900x506, 1024x768, 1280x720) show whether `huge` needs the large-text layout.
- [ ] Where it does, a test that fails without the change. Gate green.

## Notes / DO NOT
- It may be on purpose: check each game before changing it.
