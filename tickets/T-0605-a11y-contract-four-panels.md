---
id: T-0605
title: Panel accessibility contract covers Settings, ChapterSelect, TagQuiz and Explore
kind: task
status: ready
chapter: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/ui/panels.a11y.contract.test.ts, docs/ACCESSIBILITY.md]
---
## Goal
Add the four panels that are missing to the `REAL` table, using small adapters for options that differ (for example `openChapterSelect`).
- If a panel fails the contract, do NOT edit it. List it in an explicit known-gaps table that has its own assertion, and file a `T-new-*` fix ticket.
- Update `ACCESSIBILITY.md` line 36. The test reads that file, so keep the two in step.
## Acceptance
- [ ] Every passing panel is in `it.each`, and every known gap is named, with its failing reason checked.
- [ ] `corepack pnpm gate` exits 0
- [ ] Do NOT run Prettier outside these files
