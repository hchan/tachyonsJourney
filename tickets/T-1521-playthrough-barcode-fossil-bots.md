---
id: T-1521
title: Play suite: bots for the ch04 star barcode and ch08 fossil layers games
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
Local play run `~/.scratch/qa-1217/play3` cleared the ch02 kitchen (T-1520) and reached ch04, then stalled on `mg-barcode` ("Round 1 of 2", stuck 120 s). `mg-barcode`, `mg-fossil` and `mg-spin` use `fallbackClick` (first enabled button in the game root), which does not progress or reach Skip for barcode. Next stall is likely `mg-fossil` (ch08).
- Read StarBarcodeGame.ts (src/game/minigames/barcode/) and FossilLayersGame.ts (src/game/minigames/fossils/) to learn their DOM and win rules. For each, add a bot that wins (pure helper functions with unit tests, as `kitchenTilePair` / `kitchenTileLabel` do), or, where a win is not reliable, deliberately misses until the attempt panel offers "Skip for now" and takes it.
- Click helpers search for buttons INSIDE the scope (`__qa.find`, tools/qa/helpers.ts:372); never pass a button as the scope. Do not edit helpers.ts.
- Leave `mg-spin` as is (it passed in ch01).
Acceptance: unit tests for the new pure helpers; the main session re-runs `corepack pnpm qa play --local` and the run clears ch04 and ch08.
