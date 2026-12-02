---
id: T-0529
title: Science review fixes - glossary Hydrogen and Evolution wording
kind: content
status: ready
chapter: all
size: S
model: sonnet
priority: high
parent: T-0466
depends: [T-0515]
files: [src/story/glossary.ts, src/story/glossary.test.ts]
---

## Goal

`science-fact-checker` review of T-0515. Replace exactly (tags stay `established`):

1. Hydrogen: 'The lightest and most common atom. Stars join hydrogen atoms together by fusion to make light and heat.' ("burn" implies fire.)
2. Evolution: 'Slow change in living things over many generations. Those that suit their surroundings best tend to have more young.' (Old text implied change on purpose.)

Update the test only if it pins the old text. Do NOT run Prettier outside these files.

## Acceptance

- [ ] Both texts match exactly; glossary tests pass.
- [ ] `corepack pnpm gate` exits 0.
