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

- Every mini-game keeps exactly one polite live region (`a11y.contract.test.ts`), so do not add another. Put a visually hidden line inside the existing `role="status"` region and write the strength text there only when the player changes it (keys or the Weaker and Stronger buttons).
- It starts empty and is cleared on a shot and on an attempt reset, so an old strength is never left there.
- The visible `zone-strength` readout stays as it is. Give Shoot `aria-describedby="zone-strength"`, like Weaker and Stronger.
- Reuse the repo's existing visually hidden style if there is one. Update the comment about the readout.

## Acceptance
- Fails first: after a strength change the status region holds the new strength line, and Shoot is described by the readout.
- At the start of an attempt, and on a press at the limit, nothing new is written to the region.
- The a11y contract test stays green and unedited: one polite region.
- Gate green, including build.
