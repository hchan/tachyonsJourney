---
id: T-1798
title: Count a ledge the player bounces straight off
kind: bug
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1771, T-1791]
files: [src/game/minigames/platformer/PlatformerGame.ts, src/game/minigames/platformer/PlatformerGame.test.ts]
---
## Goal
A jump pressed just before touchdown fires on the landing frame, so `grounded` is already false when `PlatformerGame.update` looks. The ledge is not counted: the ledge line, energy stage and progress note wait for a later landing, and a bounce off the goal does not win. `stepPlayer` still reports `landed` and sets `respawn.platform`.

## Acceptance
- [ ] Fails first: a bounce off a new ledge updates the ledge line and plays its note once.
- [ ] A bounce off the goal wins.
