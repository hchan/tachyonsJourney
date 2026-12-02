---
id: T-0955
title: ACCESSIBILITY.md matches what is built
kind: docs
chapter: none
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [docs/ACCESSIBILITY.md]
---
## Goal
Stale lines: ~3 still says planned (T-0044) though T-0044 is done (~161); ~85 calls the canFlash rule planned though src/game/photosensitivity.test.ts enforces it; the X2 row says Proposed though applySettings.ts (~19-35) reads and watches the OS reduced-motion setting. Describe only what exists; keep owner decisions marked Open. Main session runs docs-reviewer.
## Acceptance
- [ ] No "planned (T-0044" left; every remaining (planned) item is truly unbuilt (checked against code).
- [ ] `corepack pnpm gate` exits 0.
