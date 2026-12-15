---
id: T-1209
title: Director memory test: prove red on shutdown-skip, fix fake scene manager on(), cover mini-game
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/Director.memory.test.ts, src/game/testing/fakeSceneManager.ts]
---
## Goal
From the three-disposal review of T-1205. (1) Add mutation tests: when fake stop does not emit shutdown, or StoryScene teardown is stubbed, the baseline assertions fail. (2) Give fake on() persistent semantics (only once() removes after firing) and assert listenerCount is 0 after chapter exit. (3) Add a mini-game scene factory so a mini-game stage or scene not disposed on exit is exercised, or rename the test to say Story path only. (4) Replace the 50 ms wait after exitToTitle with an awaited pending mount so it cannot pass vacuously. Red first for each.
