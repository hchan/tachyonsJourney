---
id: T-2004
title: Give the whole test suite a 30 second limit per test
kind: test
status: ready
chapter: all
priority: high
size: S
model: sonnet
depends: [T-2003]
files: [vite.config.ts, src/three/ThreeHost.test.ts, src/game/scenes/StoryScene.memory.test.ts]
---

## Goal

After T-2003 the landing check went red again under load, on 5 second timeouts in three other files (`Director.memory.test.ts`, `Director.trailer.memory.test.ts`, `EndingScene.memory.test.ts`). Any long test can hit the default limit on a busy laptop, and a false red freezes merging.

Set `testTimeout: 30_000` once in `vite.config.ts`, and take out the two single-test limits that T-2003 added. A test that hangs still fails, only later.

## Acceptance

- [ ] `vite.config.ts` sets the limit with a comment saying why; no other setting changes.
- [ ] No assertion, cycle count or test list changes.
- [ ] The full test suite passes.
