---
id: T-0255
title: Mini-game scene test harness
kind: test
status: ready
chapter: none
size: S
model: sonnet
depends: []
files: [src/game/minigames/testing/sceneHarness.ts, src/game/minigames/testing/sceneHarness.test.ts]
---

## Goal
A fake Phaser scene (graphics, time, tweens, input, keyboard, events) plus a mocked stageFrame, built from the mocks in MiniGameScene.test.ts. Drives init, create, update(dt) and shutdown, records finish results and DOM nodes. If lint/depcruise object to test-only code under src/, move it; never relax the rule.

## Acceptance
- [ ] The harness test runs a tiny MiniGameScene subclass through miss, Retry, Skip and shutdown and checks no DOM is left.
- [ ] Gate green.
