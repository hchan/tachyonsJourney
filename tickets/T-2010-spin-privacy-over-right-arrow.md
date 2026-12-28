---
id: T-2010
title: The Privacy link stays off the spin pair game's right arrow button in a 480x270 window
kind: bug
status: ready
chapter: ch01
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/spinpair/SpinPairGame.ts, src/game/minigames/spinpair/SpinPairGame.test.ts]
---

## Goal

In a 480x270 window at the largest text size, the Privacy link covers part of the right arrow button of `ch01.spin`, so a click there opens nothing in the game. Keep the link and the button apart.

Seen in headless Chrome while building T-2009; T-2009 did not change the buttons or the link.

## Acceptance

- [ ] A test that fails without the change.
- [ ] A picture at 480x270, largest text, shows all four arrow buttons clear of the Privacy link.
- [ ] 1280x720 looks the same as before.

## Notes / DO NOT

- DO NOT change rules, wording or focus order.
