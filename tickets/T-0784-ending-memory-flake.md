---
id: T-0784
title: EndingScene memory test waits for the stage instead of a fixed 50 ms
kind: task
status: ready
chapter: none
parent: none
priority: high
size: S
model: sonnet
depends: [T-0778]
files: [src/game/scenes/EndingScene.memory.test.ts, src/game/scenes/TitleScene.memory.test.ts]
---
## Goal
`EndingScene.memory.test.ts` failed one gate run each for three builders (T-0779, T-0780, T-0781) under load with "expected 0 to be greater than 0", then passed on rerun. Its `flush()` waits a fixed `setTimeout(50)` plus 20 microtask ticks for the lazy stage to mount. On a loaded machine or a cold module cache the dynamic import takes longer. T-0776 hit the same thing in `StoryScene.memory.test.ts` and fixed it by polling for `host.activeStage`. Do the same here, and in `TitleScene.memory.test.ts` if it has the same fixed wait.
## Acceptance
- [ ] `flush()` polls (for example every 10 ms, up to 2000 ms) until the condition each test needs holds (`host.activeStage` set, or memory above baseline), and fails with a clear message on timeout.
- [ ] Fails first: with the fixed wait cut to `setTimeout(0)` and no ticks, the old helper fails the "mounts" test and the new one passes.
- [ ] Both files pass 20 runs in a row: `corepack pnpm exec vitest run src/game/scenes/EndingScene.memory.test.ts --repeat 20` (or a shell loop of 20 runs if `--repeat` is not supported). `corepack pnpm gate` exits 0.
## Notes / DO NOT
Test only. Do not edit `EndingScene.ts`, `ThreeHost.ts` or the shared `src/three/testing/memoryRenderer.ts`.
