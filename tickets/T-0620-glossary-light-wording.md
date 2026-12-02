---
id: T-0620
title: Science review polish - glossary Speed of light and Light-year
kind: content
status: ready
chapter: all
size: S
model: sonnet
priority: low
parent: T-0466
depends: [T-0612]
files: [src/story/glossary.ts, src/story/glossary.test.ts]
---

## Goal

`science-fact-checker` review of T-0572 (pass, two optional improvements). Replace exactly (tags stay `established`):

1. Speed of light: 'How fast light travels in empty space: about 300,000 km every second. As far as we know, nothing can go faster.'
2. Light-year: 'A distance, not a time: how far light travels in one year. That is about 9.5 trillion km.'

Update the test only if it pins the old text. Do NOT run Prettier outside these files.

## Acceptance

- [ ] Both texts match exactly; glossary tests pass.
- [ ] `corepack pnpm gate` exits 0 (size-check included).
