---
id: T-0936
title: Redshift has two rounds, the second with one more galaxy
kind: feature
status: ready
chapter: ch10
parent: none
priority: high
size: S
model: sonnet
depends: [T-0934]
files: [src/game/minigames/redshift/RedshiftGame.ts, src/game/minigames/redshift/RedshiftGame.test.ts, src/core/redshift.ts, src/core/redshift.test.ts]
---
## Goal
At the moment one ordering wins. Round 1 uses 3 cards (gentle) or 4 (normal); round 2 adds one more card, using seed+1. Show a "Round 1 of 2" / "Round 2 of 2" DOM line (persistent element, not a second aria-live region). Only round 2 calls `win()` and `winSparkle`. "Try it easier" rebuilds the current round. Any new wording is a draft for the owner.
## Acceptance
- [ ] Fails first: after round 1 is solved, `win` has not been called and 4 or 5 cards are shown. After round 2 is solved, `win` is called once.
- [ ] Retry and skip still work in both rounds.
- [ ] `corepack pnpm gate` exits 0. Main session runs three-disposal-reviewer.
