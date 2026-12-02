---
id: T-0918
title: Document the Friends panel in the accessibility docs
kind: docs
status: draft
chapter: none
parent: T-0917
priority: low
size: S
model: sonnet
depends: [T-0917]
files: [docs/ACCESSIBILITY.md, src/game/ui/panels.a11y.contract.test.ts]
---
## Goal
Add a Friends panel row next to Bonus games in the panel table of `docs/ACCESSIBILITY.md` and in the contract list, then remove `'Friends'` from `UNDOCUMENTED` in `panels.a11y.contract.test.ts`.
## Acceptance
- [ ] The docs-listing test passes with `UNDOCUMENTED` empty; `corepack pnpm gate` exits 0.
