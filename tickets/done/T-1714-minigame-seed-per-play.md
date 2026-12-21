---
id: T-1714
title: A replayed mini-game gets a new layout
kind: feature
status: dropped
chapter: none
parent: none
priority: low
size: S
model: sonnet
depends: []
files: [src/game/boot.ts, src/game/boot.test.ts]
---
## Goal
The Director falls back to `stepIndex` as the mini-game seed (`Director.ts` about line 466) because `boot.ts` builds it without the existing `seed` option (`Director.ts` about line 72). So every replay from Chapter select gives the same layout. Decision (main session, open to owner veto): a new layout on each start from the Director; a retry inside the scene keeps its current layout (it reuses the scene's `init`).
- In `boot.ts`, pass `seed` to the Director: a function returning a 32-bit integer from an injectable random source (a `random` dep on boot's deps, defaulting to `Math.random`). Tests inject a fixed source.
- Do not edit `Director.ts` (shared file).

## Acceptance
- [ ] Fails first: with a stubbed random source, `boot` passes a `seed` option to the Director, and two starts give different `init.seed` values.
- [ ] Existing boot and Director tests still pass (they keep fixed seeds).
- [ ] Confirm in code that retry reuses `init.seed`; if it does not, STOP and report.
- [ ] `corepack pnpm test`, typecheck, lint, depcruise pass.

## Notes / DO NOT
- No new dependencies. No `crypto` call that can throw in tests without a guard.

## Dropped (2026-12-20)
Reverted under load (b4903a73) and re-landed as T-1715.
