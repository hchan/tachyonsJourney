---
id: T-0451
title: Starlight Barcode rules (spectral lines, seeded)
kind: feature
status: ready
chapter: ch04
parent: T-0448
size: S
model: sonnet
priority: normal
depends: []
files: [src/core/spectralLines.ts, src/core/spectralLines.test.ts]
---

## Goal

Pure seeded rules. Element line tables with real wavelengths (hydrogen 656/486/434/410 nm and so on for helium, sodium, calcium), a seeded mystery star, a check for missing or extra elements, and a hint that names the unmatched line positions. Normal uses 2 elements, gentle uses 1.

Science: "Each element soaks up its own set of colours, like a barcode, so we can tell what stars are made of" (established). The wavelength values need review: science-fact-checker reviews these.
Rules for this ticket: tests are written first and must fail before the code exists. Readable text is DOM text, not canvas text. Respect `prefers-reduced-motion` and the in-game setting (no motion when on). Every listener, timer, tween and DOM node is removed on teardown. Nobody can lose for good: no game over. Do NOT run Prettier outside these files.


## Acceptance

- [ ] tests fail first
- [ ] tests for the tables, the judge, determinism and the gentle mode with 1 element
- [ ] `corepack pnpm gate` exits 0
