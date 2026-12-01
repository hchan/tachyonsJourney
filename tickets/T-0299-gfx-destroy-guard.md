---
id: T-0299
title: Platformer and String games do not double-destroy graphics
kind: bug
status: ready
chapter: none
parent: none
size: S
model: sonnet
depends: []
files: [src/game/minigames/platformer/PlatformerGame.ts, src/game/minigames/platformer/PlatformerGame.test.ts, src/game/minigames/string/StringGame.ts, src/game/minigames/string/StringGame.test.ts]
---
## Goal
three-disposal-reviewer (2026-11-30): `onTeardown` runs on both SHUTDOWN and DESTROY, and `gfx.destroy()` may run on an already-destroyed display list. Guard with `if (this.gfx?.scene)` and null the field.

## Acceptance
- [ ] Test: shutdown then destroy does not throw.
- [ ] `corepack pnpm gate` exits 0.
