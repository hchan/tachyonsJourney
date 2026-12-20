---
id: T-1667
title: ZoneBand shutdown test catches a leftover pointerupoutside listener
kind: test
status: ready
chapter: ch07-a-planet-called-earth
parent: none
priority: low
size: S
model: sonnet
depends: [T-1665]
files: [src/game/minigames/zone/ZoneBandGame.test.ts]
---
## Goal
code-reviewer on T-1665: the shutdown test (ZoneBandGame.test.ts:344-365) cannot catch a missing `.off('pointerupoutside', onUp)`, because `dragStart` stays null after shutdown and `onUp` returns early anyway. Strengthen it: after shutdown, assert that the input plugin has no `pointerdown`, `pointerup` or `pointerupoutside` listeners left from the game (listener count 0, or emit pointerdown then pointerupoutside and expect no shot).

## Acceptance
- Fails first: temporarily drop `.off('pointerupoutside', onUp)` from ZoneBandGame.ts, see the test fail, then restore it (never commit the source flip; ZoneBandGame.ts is not in this ticket).
- Whole-folder vitest on src/game, typecheck, lint pass.
