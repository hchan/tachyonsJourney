---
id: T-0950
title: Glossary links match -y/-ies and -a/-ae plurals
kind: bug
chapter: none
parent: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/core/termSpans.ts, src/core/termSpans.test.ts]
---
## Goal
The plural suffix in `termSpans.ts` (~23-24) only adds `s`/`es` (T-0942). A term ending consonant+y should also match `…ies`; a term ending `a` should also match `…ae`. Keep T-0942's guard (no "es" after arbitrary letters).
## Acceptance
- [ ] Tests (fail first): `termSpans('two galaxies', ['galaxy'])` and `termSpans('supernovae', ['supernova'])` each return one span; `'stares'` still does not match `'star'`.
- [ ] `corepack pnpm gate` exits 0.
