---
id: T-0771
title: Wire redshift into MINIGAME_SCENES and make its contract cases plain literals
kind: task
status: dropped
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/a11y.contract.test.ts, src/game/minigames/reducedMotion.contract.test.ts]
---

## Goal

T-0763 added redshift cases to the a11y and reduced-motion suites with `miniGameId: REDSHIFT_ID` (a constant) because `contractIds.test.ts` rejects literal ids absent from MINIGAME_SCENES. Once redshift is wired, replace the constant with the `'ch10.redshift'` literal so the coverage check sees it.

## Acceptance

- [ ] Both suites use the literal id; `contractIds.test.ts` passes.
- [ ] `corepack pnpm gate` exits 0.

## Notes
Already done by T-0814.
