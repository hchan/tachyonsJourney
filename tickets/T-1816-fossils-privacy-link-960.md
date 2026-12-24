---
id: T-1816
title: The Privacy link stays off the fossil cards on a small window
kind: bug
status: ready
chapter: ch08
parent: none
priority: low
size: S
model: sonnet
depends: []
files: [src/game/minigames/fossils/FossilLayersGame.ts, src/game/minigames/fossils/FossilLayersGame.test.ts]
---
## Goal
Seen while building T-1805. It happened before that change too.

In `ch08.fossils` at 960x540, Text size normal, once all five layers are full the "Privacy" link
overlaps the "Fossil: Dimetrodon" card. It does the same while the miss panel is open.

## Acceptance
- [ ] At 960x540 with a full stack, the Privacy link is over no fossil card, checked by screenshot.
- [ ] A test that fails without the change.
- [ ] Gate green.
- [ ] Two teardown tests from the T-1805 review: with `requestAnimationFrame` stubbed, shutdown cancels a pending layout frame; and after two restarts there is one observer disconnect per create.
