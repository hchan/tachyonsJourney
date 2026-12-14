---
id: T-1006
title: Contract test: mini-game buttons that bind a key name it (aria-keyshortcuts)
kind: task
chapter: none
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/ariaKeyshortcuts.contract.test.ts]
---
## Goal
Add a contract test in the style of heldKey.contract.test.ts (reuse its harness, read it first): for every mini-game whose scene binds a key that also has an on-screen DOM button (Ratio, Zone, Platformer, Redshift, Fusion, String), the button carries `aria-keyshortcuts` naming that key, and it survives shutdown then create. Keep an explicit list with a reason for each game that is exempt; a new game must be added to one list or the test fails.
## Acceptance
- [ ] Test passes today and fails if any listed `aria-keyshortcuts` line is removed (check once by hand).
- [ ] No source file changes. `corepack pnpm gate` exits 0.
