---
id: T-1689
title: Test that Title to Trailer to Title leaves no stage and no GPU memory behind
kind: task
status: ready
chapter: none
parent: T-0058
priority: normal
size: S
model: sonnet
depends: [T-1691]
files: [src/game/Director.trailer.memory.test.ts]
---
## Goal
The disposal review of T-1687 found no test for the full round trip. `TrailerScene.memory.test.ts` covers the Trailer alone. A leak where the Title's `PlanetStage` and the Trailer's `ChapterStage` overlap during the handover would not be caught.

Add `src/game/Director.trailer.memory.test.ts`, modelled on `src/game/Director.memory.test.ts` (MemoryRenderer, fakeSceneManager, getThreeHost). The test should:
- start the Title, call `director.playTrailer()`, let a shot mount, then finish the trailer through `onDone` (and, in a second case, through Skip);
- assert that `renderer.info.memory` (geometries, textures) is back at the Title baseline and that exactly one stage is mounted;
- run the round trip twice, to cover the rule that a scene restarted twice must not double-register.

Test only. If a leak shows up, STOP and report it with the numbers; do not fix code in this ticket.

## Acceptance
- [ ] Fails-first: temporarily skip the stage unmount in TrailerScene teardown (local edit, not committed) and show that the new test fails.
- [ ] Whole-folder vitest for src/game, `corepack pnpm test`, typecheck and lint all pass. Headless only.
