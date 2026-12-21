---
id: T-1715
title: Re-land the per-play mini-game seed with a load-proof test
kind: bug
status: ready
chapter: none
parent: none
priority: low
size: S
model: sonnet
depends: []
files: [src/game/boot.ts, src/game/boot.test.ts]
---
## Goal
T-1714 (commit b923e045) gave each Director mini-game start a fresh seed from an injectable `random` dep in `boot.ts`. Its new test in `boot.test.ts` used `vi.waitFor` with the default 1000 ms timeout while the mini-game scene loaded; under heavy machine load it took 1007 ms, the land check went red and T-1714 was reverted. The feature itself was reviewed clean.
- Bring over T-1714's two files: `git checkout b923e045 -- src/game/boot.ts src/game/boot.test.ts` (on this fresh branch; do not merge or revert-the-revert).
- Make the new test independent of timing: wait for the start deterministically (await the same promise or lazy-load hook the code uses, or fake the loader) rather than a wall-clock wait. If a wait is truly needed, give it an explicit generous timeout (at least 10 s) and say why in a comment.

## Acceptance
- [ ] Fails first: without the `boot.ts` change, the new test fails (seed falls back to `stepIndex`).
- [ ] The test passes 20 runs in a row: `corepack pnpm exec vitest run src/game/boot.test.ts --repeat 20` (or a loop via `--repeat` if supported; otherwise run it 5 times and report).
- [ ] `corepack pnpm test`, typecheck, lint, depcruise pass.

## Notes / DO NOT
- Do not edit `Director.ts`. No new dependencies.
