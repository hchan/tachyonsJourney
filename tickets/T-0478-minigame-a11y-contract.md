---
id: T-0478
title: Accessibility check across the nine current mini-games
kind: task
status: ready
priority: high
chapter: all
parent: none
size: S
model: sonnet
depends: []
files: [src/game/minigames/a11y.contract.test.ts]
---
## Goal

Using `createSceneHarness`, build each of colourpick, dodge, fusion, platformer, ratio, spinpair, string, timing and zone. Check that each has exactly one `aria-live="polite"` region, that every button has a name, and that a control has focus after `build()`. Use a fixed list of game ids, not `MINIGAME_SCENES`. The new bonus games (kitchen, barcode, fossils) join the list in a later ticket, after T-0455.

## Acceptance

- [ ] Tests fail first (shown by removing one aria-live), then pass.
- [ ] A game that fails a check is skipped with `it.todo` naming it, and gets a `T-new-*` follow-up in the report. This ticket does not fix game code.
- [ ] `corepack pnpm gate` exits 0.
