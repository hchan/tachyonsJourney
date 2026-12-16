---
id: T-1396
title: ZoneBand removes only its own pointer handlers
kind: code
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/minigames/zone/ZoneBandGame.ts, src/game/minigames/zone/ZoneBandGame.test.ts]
---
## Goal
ZoneBandGame.ts ~172 calls input.off('pointerdown').off('pointerup'), removing every listener. Keep references to its own handlers and remove only those. Acceptance, failing first: an outside pointerdown listener is still registered after scene shutdown.
