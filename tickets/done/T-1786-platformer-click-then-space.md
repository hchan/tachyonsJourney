---
id: T-1786
title: Space still jumps after clicking a move button
kind: fix
status: done
chapter: none
parent: none
priority: high
size: S
model: sonnet
depends: []
files: [src/game/minigames/platformer/PlatformerGame.ts, src/game/minigames/platformer/PlatformerGame.test.ts, src/game/minigames/pointerOnly.contract.test.ts]
---
## Goal
From the review of T-1776. A mouse click on a move button leaves it focused, so the next Space walks instead of jumping, perhaps off the ledge.

- Stop a mouse press on the on-screen buttons from taking focus: `preventDefault` on `mousedown` (on `pointerdown` it does not stop focus). Focus stays where it was, normally on Jump.
- Tab still reaches every button, and Enter or Space on a move button reached by Tab still walks.

## Acceptance
- Fails first: `mousedown` on a move button is default-prevented.
- Holding a move button with the pointer still walks, and letting go still stops.
- Gate green, including build.
