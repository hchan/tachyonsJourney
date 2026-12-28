---
id: T-2084
title: Mini-game controls beside an open dialog cannot be used, second landing
kind: bug
status: ready
chapter: all
parent: none
priority: high
size: S
model: sonnet
depends: []
files: [index.html, src/game/ui/modalOpen.ts, src/game/ui/modalOpen.test.ts, src/game/minigames/MiniGameScene.ts, src/game/minigames/MiniGameScene.test.ts, src/game/minigames/testing/sceneHarness.ts, src/game/minigames/fossils/FossilLayersGame.test.ts, docs/ACCESSIBILITY.md]
---

## Goal

Replaces T-2077, whose commit `6a3bee3c` passed its reviews but was reverted at landing. Two tests in
`FossilLayersGame.test.ts` put `removeAttribute` on the shared fake element, so `shieldDialogs` ran there and its undo
called `host.removeEventListener`, which the fake does not have. The game itself was not at fault. Bring the work back and
close that gap.

## Acceptance

- [ ] The work of T-2077 is back: `git checkout 6a3bee3c -- <file>` for index.html, `modalOpen.ts` and its test,
      `MiniGameScene.ts` and its test, and docs/ACCESSIBILITY.md. Check first that none of them changed on master since.
- [ ] The shared fake element has what `shieldDialogs` needs, so every game's test runs the shield. The early return for
      fakes without `removeAttribute` is gone; the one for a missing host stays.
- [ ] A test through the shared harness: a mini-game marks the game box on create and leaves nothing on it after shutdown
      and two restarts.
- [ ] The test of the sheet's CSS also rejects `pointer-events: none`.
- [ ] All tests under `src/game` pass, not only the contract tests: `corepack pnpm exec vitest run src/game`.

## Notes / DO NOT

- Do not bring back the ticket file from `6a3bee3c`; T-2083 holds that follow-up.
- Do not loosen any assertion, and do not merge master into the old branch.
