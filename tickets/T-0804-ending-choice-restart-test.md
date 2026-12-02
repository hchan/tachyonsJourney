---
id: T-0804
title: EndingChoiceScene restart test, and its import-race test waits for the import
kind: test
status: ready
chapter: ch12
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/scenes/EndingChoiceScene.test.ts]
---
## Goal
EndingChoiceScene.test.ts has no restart test though create calls teardown() first, and its shutdown-during-import test (around line 115) sleeps a fixed 20 ms, so it can pass vacuously if the import is slow. Add a create, create, shutdown test; replace the sleep with awaiting the mocked panel module import plus one macrotask.
## Acceptance
- [ ] Restart test: 1 root after the second create, 0 after shutdown; it fails when this.teardown() is removed locally from create (restore after).
- [ ] The race test fails when the generation guard is removed locally (restore after). `corepack pnpm gate` exits 0.
## Notes / DO NOT
Test only; do not edit the scene.
