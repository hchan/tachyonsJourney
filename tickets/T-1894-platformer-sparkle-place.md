---
id: T-1894
title: Draw the platformer win sparkle where the hero is on screen
kind: bug
status: draft
chapter: all
parent: none
priority: low
size: S
model: sonnet
depends: []
files: [src/game/minigames/platformer/PlatformerGame.ts, src/game/minigames/platformer/PlatformerGame.test.ts]
---
## Goal
`PlatformerGame` hands `winSparkle` the hero's place in the level, not on screen. `draw()` turns a level point into a screen point with `sx` and `sy` (view scroll, and `GROUND_SCREEN_Y` with height counted upwards); the win path passes `player.x + shift` and `player.y`. In ch03.game the sparks burst below the hero, and in ch08.game (which scrolls sideways) they can land off screen. Found while building T-1888.

## Acceptance
- [ ] A test that fails without the change: on a real win (the hero lands on the goal ledge after the view has scrolled), `winSparkle` is called with the screen point at which the hero is drawn, for both ch03.game and ch08.game.

## Notes / DO NOT
DO NOT change `winSparkle` or the physics.
