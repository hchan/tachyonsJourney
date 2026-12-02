---
id: T-0567
title: Test that every scene key is unique and registered
kind: task
status: ready
chapter: none
priority: low
size: S
model: sonnet
depends: []
files: [src/game/scenes/keys.test.ts]
---
## Goal
`keys.ts` has no test. Assert that `SCENE_KEYS` values are unique and that each key is registered by `registry.ts` or `lazyScenes.ts`.
## Acceptance
- [ ] The test fails if a duplicate key value is added (local mutation).
- [ ] `corepack pnpm gate` exits 0.
