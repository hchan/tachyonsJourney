---
id: T-1440
title: Real-miss probes for the games the panel-open contract can only force open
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
T-1435 pinned `FORCED_ONLY`: games whose attempt panel the generic prober can open only by calling `missed()` directly (ch01.spin, ch02.game, ch03.game, ch05.game, ch07.game, ch08.fossils, ch08.game, ch09.game). For as many of these as is cheap, add a scripted real miss (the game's own wrong input) and take the game off `FORCED_ONLY`. Each game left on the list keeps its reason. Test-only: stop and report if a real game fails the contract.
Fails first: removing a game from `FORCED_ONLY` without a working probe fails the exact-list test.
