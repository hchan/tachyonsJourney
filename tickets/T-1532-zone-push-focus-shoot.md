---
id: T-1532
title: Ch07 push mode focuses Shoot, so Space shoots instead of pressing Weaker
kind: code
chapter: ch07-a-planet-called-earth
status: ready
priority: high
size: S
model: sonnet
parent: none
depends: []
files: [src/game/minigames/zone/ZoneBandGame.ts, src/game/minigames/zone/ZoneBandGame.test.ts]
---
## Goal
In push mode the Weaker button gets the initial focus (ZoneBandGame.ts ~l.146-155, and on retry ~l.212). The key handler skips Space/Enter when a button has focus (~l.191), so the browser clicks Weaker and a keyboard player's Space never shoots, though howToPlay says "press Space or Shoot". Focus the Shoot button in push mode at start and after retry. Hold mode is unchanged.
## Acceptance
- Fails first: a test that after build() and after a retry in push mode, `document.activeElement` is the Shoot button.
- The gate is green. Fails-first proof only in a copy under ~/.scratch, never in place.
