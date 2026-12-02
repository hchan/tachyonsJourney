---
id: T-0805
title: Lazy-import "does not open" tests wait for the import, not a fixed sleep
kind: test
status: ready
chapter: none
parent: none
priority: low
size: S
model: sonnet
depends: []
files: [src/game/scenes/TitleScene.lazyCredits.test.ts, src/game/ui/FactBookPanel.test.ts]
---
## Goal
TitleScene.lazyCredits.test.ts (around line 83) sleeps 200 ms and FactBookPanel.test.ts (around line 241) sleeps 50 ms before asserting nothing opened; both can pass vacuously when the import is slow. Await the same module, then one macrotask.
## Acceptance
- [ ] Each test fails when its dispose/closed guard is removed locally, passes with it (restore after).
- [ ] No fixed sleep over 0 ms left in either test. `corepack pnpm gate` exits 0.
