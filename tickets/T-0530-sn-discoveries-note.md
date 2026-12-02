---
id: T-0530
title: Update SCIENCE-NOTES SN-006/SN-042 for 15 discoveries
kind: docs
status: ready
chapter: all
parent: T-0466
priority: low
size: S
model: sonnet
depends: [T-0514]
files: [docs/SCIENCE-NOTES.md]
---
## Goal
`discoveries.ts` now has 15 entries (1779 to 2018). Update the SN-042 count, date range and sources, and add one row per new entry with its source and check date.
## Acceptance
- [ ] The rows match `src/story/discoveries.ts`
- [ ] `corepack pnpm gate` exits 0
## Notes / DO NOT
Change docs only, nothing in `src/`.
