---
id: T-0796
title: UI-SCALE.md says main.ts does not use uiRootFor, but it does
kind: docs
status: ready
chapter: none
parent: none
priority: low
size: S
model: haiku
depends: []
files: [docs/UI-SCALE.md]
---
## Goal
The doc says "It is not called by `main.ts` yet", but `src/main.ts` calls `uiRootFor`. The doc also never mentions Text size (1, 1.25 or 1.5, set as root font-size by applySettings).
## Acceptance
- [ ] `grep -n "not called by" docs/UI-SCALE.md` prints nothing. A Text size section names `TEXT_SCALE`. `corepack pnpm gate` exits 0.
