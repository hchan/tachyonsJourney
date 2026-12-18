---
id: T-1520
title: Play suite: the kitchen bot clicks tiles that its scope cannot find
kind: bug
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [tools/qa/suites/playthrough.ts, tools/qa/suites/playthrough.test.ts]
---
## Goal
Local play run `~/.scratch/qa-1217/play2` (after T-1519) still stalls on `mg-kitchen` ("Helium-4 made: 0 of 2"). Cause: playthrough.ts ~l.545 calls `clickEl(cdp, '.', '[data-kitchen-tile="i"]')`, but `__qa.find` (tools/qa/helpers.ts:372) looks for buttons INSIDE the scope elements, and a tile button has none, so nothing is ever clicked.
- Click each tile with scope `[data-kitchen-grid]` and a regex on the tile's aria-label, which is `row R, column C, <name>` (StarKitchenGame.ts:199): `^row ${row}, column ${col},` with row = floor(i/5)+1, col = i%5+1. Do not edit helpers.ts.
- Put the label-regex construction in a small pure exported function and unit test it (index 0 -> row 1 column 1; index 24 -> row 5 column 5; index 7 -> row 2 column 3).
- Also check the other bots for the same mistake (a scope that is itself the button) and fix any in the same file.
Acceptance: unit tests pass; the main session re-runs `corepack pnpm qa play --local` and the run clears the kitchen.
