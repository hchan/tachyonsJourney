---
id: T-2072
title: Show the star kitchen win sparkle where the board does not cover it
kind: bug
status: draft
chapter: ch02
parent: T-1933
priority: low
size: S
model: sonnet
depends: [T-2068]
files: [src/game/minigames/kitchen/StarKitchenGame.ts, src/game/minigames/kitchen/StarKitchenGame.test.ts]
---

## Goal

The win sparkle is drawn on the Phaser canvas at the middle of the world (640, 360), and the kitchen's DOM board sits there.
Seen at 1280x720 with device scale 2 after T-2068: all 12 sparks are under the board, so the player sees none. Colour pick's
cards cover part of its sparkle too, but much of it still shows.

## Acceptance

- [ ] A test that fails without the change.
- [ ] A picture at 1280x720 of a kitchen win with the sparkle visible, opened by the builder.

## Notes / DO NOT

- Do not change wording, rules, hit areas, focus order or layout.
