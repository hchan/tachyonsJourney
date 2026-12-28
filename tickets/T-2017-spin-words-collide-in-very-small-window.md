---
id: T-2017
title: The spin pair game keeps all four arrow buttons on one row in very small windows with the largest text
kind: bug
status: ready
chapter: ch01
parent: none
priority: low
size: S
model: sonnet
depends: []
files: [src/game/minigames/spinpair/SpinPairGame.ts, src/game/minigames/spinpair/SpinPairGame.test.ts]
---

## Goal

In a 320x180 window at the largest text size, `ch01.spin` keeps room for the Privacy link beside the arrow buttons even though they no longer fit on one row. The fourth button wraps to a second row that is entirely below the window. Where no fit keeps one row, give up the room for the link.

## Acceptance

- [ ] A test that fails without the change.
- [ ] Pictures at 320x180 and 336x189, largest text, show four arrow buttons on one row.
- [ ] 440x248, 480x270 and 1280x720 look the same as before.

## Notes / DO NOT

- DO NOT change rules, wording or focus order.
- Known limits, left as they are: in windows narrower than about 388px the row is still cut off at the bottom, and the Privacy link can cover part of the right button.
- This ticket was first about the "Good. 1 of 4." line drawn over the mission at 440x248 with the largest text. That stays. The mission wraps to three lines and ends at 162px, which leaves 86px where a 66px button and a 35px line need 101px. The wrap comes from `MISSION_SIDE` in `MiniGameScene.ts`, which every mini-game shares, and it is not worth changing for this one size.
