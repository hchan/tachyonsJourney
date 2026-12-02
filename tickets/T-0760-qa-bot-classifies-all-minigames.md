---
id: T-0760
title: Play bot recognises the spin, barcode, fossil, kitchen and redshift mini-games
kind: bug
status: ready
chapter: all
parent: none
priority: high
size: S
model: sonnet
depends: []
files: [tools/qa/helpers.ts, tools/qa/helpers.test.ts, tools/qa/suites/playthrough.ts]
---
## Goal
`qa play` ended "stuck on unknown in ch01-she-said-yes" (~/.scratch/qa-runs/t0748-2-play/report.json): `__qa.screen()` has no kind for `[data-spin-ui]`, so `playMini` never ran. Barcode, fossil, kitchen and redshift roots are missing too.
## Acceptance
- [ ] helpers.test.ts (existing `runInNewContext` fake-document pattern): a visible `[data-spin-ui]` gives `mg-spin`; fails first (`unknown`).
- [ ] Guard test: every `setAttribute('data-<name>-ui'` in `src/game/minigames/**/*.ts` (not tests) is named in `PAGE_HELPERS`; fails first for spin, barcode, fossil, kitchen and redshift.
- [ ] `screen()` returns `mg-spin`, `mg-barcode`, `mg-fossil`, `mg-kitchen`, `mg-redshift`.
- [ ] `playMini`: for these kinds, click Try again/Retry if shown, else the first enabled button in the game root, so the existing Skip path ends the game.
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
No `src/` changes. Do not run `--remote` (the main session does the remote run).
