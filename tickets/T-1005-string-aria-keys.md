---
id: T-1005
title: String: the Skip button names its key (aria-keyshortcuts)
kind: task
chapter: none
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/string/StringGame.ts, src/game/minigames/string/StringGame.test.ts]
---
## Goal
Give the String game's Skip button `aria-keyshortcuts="S"` (verify the bound key in the handler).
## Acceptance
- [ ] Test (fails first): Skip has the right `aria-keyshortcuts`, and it survives a restart.
- [ ] `corepack pnpm gate` exits 0.
## Notes
Read node_modules/phaser/skills/input-keyboard-mouse-touch SKILL.md. No new player-facing text. Main session runs three-disposal-reviewer. Held-key contract (heldKey.contract.test.ts) must still pass.
