---
id: T-1519
title: Play suite: a Star Kitchen bot so the run gets past the ch02 kitchen step
kind: test
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [tools/qa/suites/playthrough.ts, tools/qa/suites/playthrough.test.ts]
---
## Goal
Since T-1511 the Star Kitchen (`ch02.kitchen`) is a chapter step, not a bonus. The remote play run (`~/.scratch/qa-1217/play1`) reached `mg-kitchen` and sat there until the 1200 s limit: `playMini` has no bot for it (playthrough.ts ~l.478) and `fallbackClick` just clicks tile 0 inside `[data-kitchen-ui]`, which never wins and never reaches Skip. The 120 s stuck detector also never fires because the signature keeps changing.
- Add a real `mg-kitchen` bot: pick the tiles that fuse toward helium-4 (read the `[data-kitchen-tile]` buttons' text), or, if that is not reliable, deliberately miss until the attempt panel offers "Skip for now" and click it. Prefer the winning path; keep the Skip path as the fallback after N tries.
- Make the stuck detector also trip when the same mini-game step has been open for more than a set time even if its text changes (cap per mini-game, e.g. 240 s), so a stalled game reports a BUG instead of running to the limit.
- Pure-function parts get a unit test in playthrough.test.ts. No real Chrome or GPU host in tests.
Acceptance: unit tests for the new tile-choice and cap logic; the main session re-runs `corepack pnpm qa play --remote` afterwards to check the run reaches the ending.
