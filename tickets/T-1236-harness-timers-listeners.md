---
id: T-1236
title: Harden sceneHarness fireDueTimers, listenerCount and the lateResult test
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/testing/sceneHarness.ts, src/game/minigames/testing/sceneHarness.test.ts, src/game/minigames/lateResult.contract.test.ts]
---
## Goal
From the T-1230..T-1234 review. Keep existing behaviour of update() and all other tests.
- listenerCount(name?) counts one event when a name is given, the total otherwise.
- Rename fireDueTimers to fireAllTimers (it ignores delay), pass args and scope for array delayedCall and addEvent options; combine the two removed assignments.
- sceneHarness.test.ts: cases for fireAllTimers (plain timer, loop timer, array delayedCall with args and scope) and listenerCount per event.
- lateResult.contract.test.ts: add a stub whose timer survives shutdown and assert fireAllTimers reports it (positive control); header comment says the shared-bus check guards future subscribers, since no scene subscribes today.
No scene code changes.
