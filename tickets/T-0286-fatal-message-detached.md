---
id: T-0286
title: FatalMessage re-shows if its cached root was detached
kind: bug
status: ready
chapter: none
parent: none
size: S
model: sonnet
depends: []
files: [src/game/ui/FatalMessage.ts, src/game/ui/FatalMessage.test.ts]
---
## Goal
three-disposal-reviewer (2026-11-30). The WeakMap cache returns the old handle even if its root was removed, so a second call shows nothing. Check `root.isConnected`; if detached, build a fresh one.

## Acceptance
- [ ] Test: remove the root, call again, message is visible.
- [ ] `corepack pnpm gate` exits 0.
