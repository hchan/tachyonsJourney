---
id: T-0483
title: One aria-live region in spinpair and zone
kind: task
status: draft
priority: medium
chapter: all
parent: T-0478
size: S
model: sonnet
depends: [T-0478]
files: [src/game/minigames/spinpair/SpinPairGame.ts, src/game/minigames/zone/ZoneBandGame.ts, src/game/minigames/a11y.contract.test.ts]
---
## Goal

SpinPairGame.ts:304 and :308 and ZoneBandGame.ts:83 and :86 each create two `aria-live="polite"` regions. Merge each pair into one, then remove the two `live` entries from KNOWN_FAILURES in a11y.contract.test.ts.

## Acceptance

- [ ] Each game has exactly one polite live region after build().
- [ ] `corepack pnpm gate` exits 0.
