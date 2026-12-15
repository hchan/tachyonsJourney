---
id: T-1173
title: Mini-game contract: check timers and tweens after a restart
kind: test
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/game/minigames/allGames.contract.test.ts, src/game/minigames/sceneHarness.ts]
---
## Goal
The lifecycle block checks window, pointer, key, scene-event and DOM leftovers, not timers or tweens. The harness records h.timers and h.tweens with a removed flag. Add checks over every game after shutdown and restart, ignoring one-shot delayedCalls that already fired (add a fired flag to the harness if needed). Add a deliberately broken stub that leaks a timer and a test that the checker catches it. Pattern: the existing broken-stub self-checks.
