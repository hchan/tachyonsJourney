---
id: T-0634
title: List RecapQuiz in docs/ACCESSIBILITY.md and drop the contract test's UNDOCUMENTED set
kind: task
status: done
chapter: none
priority: low
size: S
model: sonnet
files: [docs/ACCESSIBILITY.md, src/game/ui/panels.a11y.contract.test.ts, docs/README.md]
---
## Goal
Add RecapQuiz (dialog) and ChapterRecapCard (inline region, not a dialog) to the DOM panel table in docs/ACCESSIBILITY.md, then delete `UNDOCUMENTED` from the contract test.
## Acceptance
- [ ] The docs test checks RecapQuiz too
- [ ] `corepack pnpm gate` exits 0

## Closed (T-0831, 2026-12-01)
Met: `UNDOCUMENTED` in src/game/ui/panels.a11y.contract.test.ts is empty and docs/ACCESSIBILITY.md lists RecapQuiz.
