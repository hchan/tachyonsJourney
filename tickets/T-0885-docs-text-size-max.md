---
id: T-0885
title: Docs list the max (200 %) text size
kind: docs
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [docs/SAVE-FORMAT.md, docs/PLAYER-SHELL.md, docs/ACCESSIBILITY.md, docs/AUDIENCE.md, docs/UI-SCALE.md]
---
## Goal
`TextSize` has included `'max'` since T-0823 (`src/story/types.ts` ~160), but these five docs still say `normal`, `large` or `huge` only. AUDIENCE.md also still calls the Settings screen "planned (T-0044)".
## Acceptance
- [ ] Before: `grep -nE "normal.{0,4}large.{0,6}huge" docs/*.md` prints lines in these files without max; afterwards each lists max (label "Biggest (200 %)").
- [ ] PLAYER-SHELL gives max as 200 %, taken from `TEXT_SCALE` in code (src/core/save.ts). AUDIENCE drops "planned" for Settings.
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
Describe only what exists. Leave `docs/qa/resolutions.md` (a past QA run record).
