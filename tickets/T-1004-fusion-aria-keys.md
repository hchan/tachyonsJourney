---
id: T-1004
title: Fusion: the H and L buttons name their keys (aria-keyshortcuts)
kind: task
chapter: none
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/fusion/FusionGame.ts, src/game/minigames/fusion/FusionGame.test.ts]
---
## Goal
Give each Fusion on-screen button the key the scene binds (H, L; read the handler) as `aria-keyshortcuts`.
## Acceptance
- [ ] Test (fails first): each control has the right `aria-keyshortcuts`, and it survives a restart.
- [ ] `corepack pnpm gate` exits 0.
## Notes
Read node_modules/phaser/skills/input-keyboard-mouse-touch SKILL.md. No new player-facing text. Main session runs three-disposal-reviewer. Held-key contract (heldKey.contract.test.ts) must still pass.
