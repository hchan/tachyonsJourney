---
id: T-0519
title: Review fixes - Hydrogen reduced-motion OFF, EndingScene stale lazy import
kind: fix
status: ready
chapter: none
size: S
model: sonnet
priority: high
depends: [T-0446, T-0496]
files: [src/game/actors/Hydrogen.ts, src/game/actors/Hydrogen.test.ts, src/game/scenes/EndingScene.ts, src/game/scenes/EndingScene.test.ts]
---

## Goal

Code review of T-0496 and T-0446 found:

1. `Hydrogen.ts` `onRegistryChange`: `if (value === true)` ignores the OFF transition, so after reduced motion is turned on then off mid-game, every later `launch()` still jumps straight to the centre. Call `this.setReducedMotion(value === true)` and make `setReducedMotion(false)` actually clear the flag. Document (JSDoc) that `onArrive` runs synchronously when reduced motion is on.
2. `EndingScene.ts` `create()`: the lazy found-list import is guarded by one `cancelled` boolean that is reset on each `create()`, so a stale import from a previous run can pass the check after a fast shutdown/restart. Replace it with a per-run token (`const run = ++this.runId; if (run !== this.runId) return`). Change `.then(ok, err)` to `.then(ok).catch(err)` so a throw while building the list falls back the same way as a failed import.

Do NOT run Prettier outside these files.

## Acceptance

- [ ] Test: reduced motion on then off, then `launch()` tweens again (fails first).
- [ ] Test: shutdown and restart before the first import resolves, and the stale callback does nothing (fails first).
- [ ] `corepack pnpm gate` exits 0.
