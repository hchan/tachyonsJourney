---
id: T-0085
title: ch08 on the PlatformerKit (Molly carries the acorn home)
kind: feature
status: draft
chapter: ch08
parent: T-0046
size: S
model: sonnet
depends: [T-0050]
files: [src/game/minigames/platformer/PlatformerGame.ts, src/game/minigames/platformer/platformerConfig.ts, src/game/minigames/platformer/platformerConfig.test.ts, src/game/minigames/platformer/entry.ts]
---
## Goal
T-0050 ships the kit with the ch03 config (Garry jumps up through moving windows). This ticket adds the ch08 config to the same scene: sideways scrolling, Molly jumps 4-6 gaps from the Acorn tree to her burrow carrying the acorn. A fall drops her back to the last ledge with the acorn; it never ends the run. Variant chosen from `init.chapterId` via `platformerConfig.ts`. Add `'ch08.game'` to `platformer/entry.ts`.

## Acceptance
- [ ] `platformerConfig.test.ts`: the ch08 config has a sideways direction, gaps all reachable with the kit's jump, and a checkpoint per ledge. Fails before the change.
- [ ] Every 2nd fall counts as one miss through `missed()` (T-0081), so the hint shows early; skip after 2 misses. `corepack pnpm gate` passes.

## Notes / DO NOT
- Forgiving physics (coyote time, jump buffer) come from T-0050; do not tune them here.
- If T-0050 names its files differently, use its names and say so in the report.
