---
id: T-1002
title: Redshift: the first miss is free, buttons name their keys
kind: feature
chapter: none
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/redshift/RedshiftGame.ts, src/game/minigames/redshift/RedshiftGame.test.ts]
---
## Goal
Copy the Platformer/Timing/Fusion free first miss (see T-0992, T-0993 in git log): the first miss in each attempt shows the existing hint line, keeps progress and does not call `missed()`; the second does. Reset the free try on retry and restart. Main-session decision 2026-12-02 (owner delegated). Also set aria-keyshortcuts on the redshift DOM controls to the keys the scene actually binds (left/right/Enter; read the handlers).
## Acceptance
- [ ] Test (fails first): the first miss shows the hint, the retry panel stays closed and `missed()` is not called; the second miss calls it; after retry the free try is back.
- [ ] Test: each control has the right `aria-keyshortcuts` and it survives a restart.
- [ ] `corepack pnpm gate` exits 0.
## Notes
Read node_modules/phaser/skills/input-keyboard-mouse-touch SKILL.md. No new player-facing text. Main session runs three-disposal-reviewer. Held-key contract (heldKey.contract.test.ts) must still pass.
