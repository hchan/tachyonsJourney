---
id: T-1441
title: Real-miss probes for the five games still on FORCED_ONLY
kind: test
chapter: none
status: ready
priority: low
size: M
model: sonnet
depends: []
files: [src/game/minigames/panelOpenInput.contract.test.ts]
---
## Goal
T-1440 left ch01.spin, ch03.game, ch07.game, ch08.fossils and ch08.game on `FORCED_ONLY` with the `SCRIPTED` reason. Add a scripted real miss for each (the game's own wrong input; ch07's push mode needs more than the weakest shot, so read ZoneBandGame and zone.ts for the shot that misses) and take each game off the list. Any game that still cannot be scripted stays with its reason. Test-only: stop and report if a real game fails the contract.
Fails first: removing a game from `FORCED_ONLY` without a working probe fails the exact-list test.
