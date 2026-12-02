---
id: T-0749
title: Hedge the "further away" wording in redshift hintFor
kind: content
status: ready
chapter: ch10
parent: T-0812
priority: low
size: S
model: sonnet
depends: [T-0711]
files: [src/core/redshift.ts, src/core/redshift.test.ts]
---
## Goal
`hintFor` in `src/core/redshift.ts` says the galaxy with the redder line "is further away" and "the more a line has moved towards red, the further away the galaxy is". The RedshiftGame win line (T-0712) says "usually means a galaxy further away", because peculiar motion can matter for near galaxies. Make the hint wording match: add "usually". Update its test. Copy stays a draft for the owner.
## Acceptance
- [ ] Both hint sentences hedge with "usually"; tests updated; `corepack pnpm gate` exits 0.
