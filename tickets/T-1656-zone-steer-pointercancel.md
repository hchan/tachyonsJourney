---
id: T-1656
title: Zone steer buttons release on pointercancel and ignore browser touch
kind: bug
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/zone/ZoneBandGame.ts, src/game/minigames/zone/ZoneBandGame.test.ts]
---
## Goal
The hold-mode steer buttons (about lines 124-138) listen for pointerdown, pointerup, pointerleave and blur but not pointercancel, and lack touch-action:none, so a touch can stick or be cancelled. Match the Platformer buttons: set touch-action:none and add a pointercancel handler that sets steer back to 0. Only these two files.

## Acceptance
- Test: pointerdown then pointercancel on the toward button gives steer 0; button.style.touchAction is 'none'. Fails first (run before the fix, never commit a flip). Run whole-folder vitest src/game/minigames, typecheck, lint. three-disposal-reviewer afterwards.
