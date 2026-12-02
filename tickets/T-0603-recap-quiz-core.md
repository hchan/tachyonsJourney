---
id: T-0603
title: Pure "which chapter was this from?" recap quiz
kind: feature
status: ready
chapter: all
parent: T-0466
priority: normal
size: S
model: sonnet
depends: []
files: [src/core/recapQuiz.ts, src/core/recapQuiz.test.ts]
---
## Goal
Add `buildRecapQuiz(groups: readonly FactBookChapter[], seed: number)`.
- It builds up to 5 questions. Each question has one fact title and asks which finished chapter it came from, with 2 or 3 chapter choices.
- Randomness comes only from `src/core/rng.ts`, using the seed.
- `canRecapQuiz` is false when fewer than 2 chapters are finished.
- `explainRecap(answer, picked)` gives a kind sentence, never a shaming one.
## Acceptance
- [ ] Tests check: the same seed gives the same quiz, the correct choice is always present, there are no duplicate choices, and only finished chapters are used.
- [ ] `corepack pnpm gate` exits 0
- [ ] Do NOT run Prettier outside these files
