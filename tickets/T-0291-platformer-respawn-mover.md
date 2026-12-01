---
id: T-0291
title: Platformer respawn follows a moving platform
kind: bug
status: ready
chapter: none
parent: none
size: S
model: sonnet
depends: []
files: [src/core/platformer.ts, src/core/platformer.test.ts]
---
## Goal
code-reviewer (2026-11-30, T-0250): landing on a moving platform stores absolute respawn coordinates; after a fall the player can respawn over air and loop forever (soft lock for a child). Store the platform index and x offset and respawn on that platform's current position (or only record respawn on static platforms).

## Acceptance
- [ ] Test: land on a mover, fall, respawn is grounded on the mover's current position.
- [ ] `corepack pnpm gate` exits 0.
