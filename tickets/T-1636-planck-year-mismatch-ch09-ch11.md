---
id: T-1636
title: Drop the Planck 2018 year where the numbers are the 2013 ones
kind: content
status: ready
chapter: ch09
parent: none
priority: low
size: S
model: sonnet
depends: []
files: [src/story/chapters/ch09-smartest-man.ts, src/story/chapters/ch11-war-within-the-universe.ts, src/story/chapters/ch05-ch09.test.ts, src/story/chapters/ch11-war-within-the-universe.test.ts]
---
## Goal
The science review found 5/27/68 are Planck's 2013 figures; the 2018 results round to about 5/26/69. T-1633 dropped the year in `ch09.fact.dark`. Do the same in ch09 `ch09.fact.ratio-real` ("Planck, 2018") and ch11 line 123 ("The Planck satellite (2018) found ..."): remove the year, keep every number and tag. Stay within the 35-word fact cap. Find and update any test that pins "2018" (`git grep -n 2018 src/story`); add any such test file to `files` via the main session first if it is not listed.

## Acceptance
- Fails first: a test finds no "2018" next to Planck in ch09 or ch11 text.
- science-fact-checker runs. Run `corepack pnpm exec vitest run src/story`. Gate green.
