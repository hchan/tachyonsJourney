---
id: T-0753
title: Entry chunk is at its 31.26 kB gzip budget; make headroom
kind: cleanup
status: done
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: [T-0714]
files: []
---
## Goal
After T-0714 the entry chunk is 31.26 kB gzip, exactly at its budget, so the next scene change fails `size`. Move something large out of the entry chunk (or have the owner raise the budget in the size config) to leave headroom.
## Acceptance
- [ ] Entry chunk at least 1 kB gzip under budget; `corepack pnpm gate` exits 0.
## Notes / DO NOT
- Fill in `files:` when picking this up. Do not weaken the budget without the owner.

## Closed (T-0831, 2026-12-01)
Met: `corepack pnpm size` shows the entry chunk at 29.54 kB gzip against a 31.26 kB budget (1.72 kB headroom).
