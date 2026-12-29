---
id: T-2125
title: An ending's backdrop holds still when reduced motion is switched on
kind: bug
status: ready
chapter: none
parent: T-1933
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/scenes/EndingScene.ts, src/game/scenes/EndingScene.test.ts, docs/THREE-BRIDGE.md]
---

## Goal

`EndingBackdropStage.update` in `src/game/scenes/EndingScene.ts` asks for `pose(elapsed, reducedMotion)`, and the
reduced pose is always the opening one. So a player who switches reduced motion on partway through an ending sees the
backdrop jump: the dimmed Big Freeze snaps back to full brightness, and the spread or gathered galaxies snap back to
their first size. Switching it off again jumps the other way. Found by the leak review of T-2123.

The backdrop should stop where it is, and carry on from there when the setting is switched off.

## Acceptance

- [ ] Switching reduced motion on mid-ending leaves scale and opacity exactly where they were, and they stay there.
- [ ] Switching it off carries on from that same pose, with no jump.
- [ ] An ending opened with reduced motion already on still shows the opening pose and never moves.
- [ ] The tests cover all three, on the Big Freeze and one galaxy ending, and the first two fail without the change.

## Notes / DO NOT

- Motion stays a function of time: count the milliseconds spent moving, never a per-frame step.
- Do not change the motions or `src/three/stages/endingBackdrops.ts`.
- `docs/THREE-BRIDGE.md` changes only if it describes this behaviour.
