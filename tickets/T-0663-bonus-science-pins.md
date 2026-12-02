---
id: T-0663
title: Pin bonus-game science values (spectral lines, fossil ages) to sources
kind: content
status: ready
chapter: all
parent: T-0448
priority: normal
size: S
model: sonnet
depends: []
files: [src/core/spectralLines.ts, src/core/spectralLines.test.ts, src/core/fossilLayers.ts, src/core/fossilLayers.test.ts]
---
## Goal
T-0448 asked for a science review of the fossil ages and wavelengths. Add tests that pin each value to a cited reference (a source comment on each row), for example hydrogen Balmer lines at 656.3, 486.1, 434.0 and 410.2 nm. Check that fossil ages are in increasing order and fit their geological periods. Fix any value that is wrong. Run science-fact-checker.
## Acceptance
- [ ] A test fails first on any value without a source.
- [ ] The science-fact-checker verdict is clean.
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
Do NOT run Prettier outside these files. Leave docs/SCIENCE-NOTES.md alone (T-0649 owns it); file a `T-new` for the rows.
