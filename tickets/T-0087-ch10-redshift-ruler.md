---
id: T-0087
title: ch10 Redshift Ruler mini-game (after the chapter is approved)
kind: feature
status: dropped
chapter: ch10
parent: T-0046
size: M
model: sonnet
depends: [T-0040, T-0080, T-0081]
files: [src/core/redshift.ts, src/core/redshift.test.ts, src/game/minigames/redshift/RedshiftGame.ts, src/game/minigames/redshift/entry.ts]
---
## Goal
Blocked on T-0040: the chapter 10 story is not approved, and its `miniGame.family` is still `placeholder`. Until then ch10 keeps `PlaceholderMiniGame`, which keeps the 1-12 path playable.

Once approved: show 3-4 galaxies with a spectral line each; the child sorts them nearest to furthest by how far the line has slid toward red (further = faster = redder, Hubble). Lines also differ in a position marker, so colour is never the only cue. Pure judging in `src/core/redshift.ts`. Wire `'ch10.game'` -> `SceneKey.Redshift` in `redshift/entry.ts`.

## Acceptance
- [ ] `redshift.test.ts`: ordering judge and tolerance; fails before the change.
- [ ] Wrong order is a miss through `missed()`; skip after 2. Colour-blind check recorded. `corepack pnpm gate` passes.

## Notes / DO NOT
- If T-0040 picks the Fleming left-hand-rule chapter instead, drop this ticket and reuse T-0054 for ch10.
- Changing the ch10 data file (family, mission text) belongs to T-0040, not here.

## Closed (T-0831, 2026-12-01)
Dropped: replaced by T-0814 (wire RedshiftGame as a scene), which is done.
