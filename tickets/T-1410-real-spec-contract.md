---
id: T-1410
title: Run each chapter's real spec through its mini-game
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/realSpec.contract.test.ts]
---
## Goal
Shared tests use a made-up spec (hint 'Shared hint', ch02). New contract test: for every chapter game id in src/game/scenes/minigameMap.ts, take the real spec from CHAPTERS, make one miss and assert that chapter's real hint shows, then a second miss shows Skip, which reports skipped. Fails first: a test scene that ignores spec.hint must fail the test (show it). Test only, no src edits.
