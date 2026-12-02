---
id: T-0573
title: Discovery for ch03 - Villard finds gamma rays (1900)
kind: content
status: ready
chapter: ch03
parent: T-0466
priority: normal
size: S
model: sonnet
depends: []
files: [src/story/discoveries.ts, src/story/discoveries.test.ts, docs/SCIENCE-NOTES.md]
---
## Goal
Add `villard-gamma-rays`: in 1900, Paul Villard found that radium gives off rays that are even harder to stop than X-rays. Tag it `established`, link `factIds: ['ch03.fact.gamma']` and `chapterIds: ['ch03-birth-of-gamma-ray']`, and keep `learned` to 35 words or fewer.
## Acceptance
- [ ] A test checks that ch03 has a discovery of its own.
- [ ] SN-006 in SCIENCE-NOTES is updated.
- [ ] `science-fact-checker` has been run.
- [ ] `corepack pnpm gate` exits 0
- [ ] Do NOT run Prettier outside these files
