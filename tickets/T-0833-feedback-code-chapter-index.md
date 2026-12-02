---
id: T-0833
title: Feedback export code tags chapters by list position, not a hash
kind: bug
status: ready
chapter: none
parent: T-0045
priority: normal
size: S
model: sonnet
depends: [T-0828]
files: [src/core/feedback.ts, src/core/feedback.test.ts]
---
## Goal
`exportCode` tags each chapter with a 2-character hash of its id, so two chapters could collide. Take the ordered chapter id list as a parameter (core stays pure; callers pass `CHAPTERS.map(c => c.id)`) and encode each chapter by its index (one base-36 character), with unknown ids skipped.
## Acceptance
- [ ] Test fails first: 12 distinct chapters give 12 distinct tags; the code stays under 40 characters.
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
No phaser or DOM imports.
