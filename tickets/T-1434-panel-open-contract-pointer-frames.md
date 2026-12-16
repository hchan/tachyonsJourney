---
id: T-1434
title: Panel-open contract drives pointer and frame input
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: [T-1433]
files: [src/game/minigames/panelOpenPointer.contract.test.ts, src/game/minigames/testing/sceneHarness.ts]
---
## Goal
For Dodge (ch01.game, ch11.game): run `h.update(16)` until the game's own miss opens the panel, then send pointer down/move/up, arrow keys and more frames; assert no second miss, no result, Skip state unchanged, and the player does not move. For TimingRing (ch06.game): send a press to its zone; the harness's fake zone must keep its listeners (change in sceneHarness.ts) so this path can be driven. Do not change game code; if a real game fails, stop and report.
Fails first: a stub whose `pointerdown` handler misses without checking the panel is caught.
