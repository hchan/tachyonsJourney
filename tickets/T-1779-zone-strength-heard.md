---
id: T-1779
title: Zone game announces the push strength
kind: bug
status: ready
chapter: none
parent: none
priority: low
size: S
model: sonnet
depends: []
files: [src/game/minigames/zone/ZoneBandGame.ts, src/game/minigames/zone/ZoneBandGame.test.ts]
---
## Goal
Arrow keys change the push strength while focus is on Shoot, and a screen reader hears nothing.

- Make the `zone-strength` readout a polite, atomic live region, and give Shoot `aria-describedby="zone-strength"`. Update the comment there that says it is not a live region.

## Acceptance
- Fails first: the readout is a polite live region and Shoot is described by it.
- A press at the limit changes no text.
- Gate green, including build.
