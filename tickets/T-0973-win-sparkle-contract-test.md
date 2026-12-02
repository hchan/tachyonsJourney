---
id: T-0973
title: Contract test - every mini-game win shows the gentle sparkle
kind: test
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: [T-0956, T-0960, T-0961, T-0970, T-0971]
files: [src/game/minigames/winSparkle.contract.test.ts]
---
## Goal
For each scene in MINIGAME_SCENES, `vi.mock('./winSparkle')`, drive a win through the existing harness (read only, do not edit sceneHarness.ts) and expect exactly one sparkle call. Exceptions go on a named list with a reason: Fusion (keeps its own burst, main-session decision 2026-12-02), and placeholders. No `it.todo`.
## Acceptance
- [ ] Red if any dependency's sparkle call is removed; green on master after they land.
- [ ] `corepack pnpm gate` exits 0.
