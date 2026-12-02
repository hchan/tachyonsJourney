---
id: T-0942
title: Glossary term links also match simple plurals
kind: bug
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: [T-0939]
files: [src/core/termSpans.ts, src/core/termSpans.test.ts]
---
## Goal
`termSpans` matches the exact glossary term only, so "fossils", "photons" and "mammals" in chapter text never link to their entries (found by T-0939). Also match a simple plural ending (`s`, `es`) at a word boundary, linking the whole word to the singular entry. Do not match inside longer words.
## Acceptance
- [ ] Fails first: "fossils" links to Fossil, "photons" links to Photon, and "fossilised" does not link to Fossil.
- [ ] Existing termSpans tests stay green. `corepack pnpm gate` exits 0.
