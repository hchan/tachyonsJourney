---
id: T-0906
title: Science notes rows for spectral lines and fossil ages
kind: docs
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [docs/SCIENCE-NOTES.md]
---
## Goal
Replaces draft T-0668 (its dependency T-0649 never existed). In `docs/SCIENCE-NOTES.md`, add one row for each `LINE_REFERENCES` entry in `src/core/spectralLines.ts` and for each fossil layer `periodMya` in `src/core/fossilLayers.ts`. Give each row its value, a reliable source (NIST, ICS chart, etc.) and a science tag (`established`/`best-idea`/`what-if`). Number the rows on from the last SN id (SN-047). Describe only values that exist in the code.
## Acceptance
- [ ] Fails first: a grep for each element id and each period finds a row.
- [ ] `corepack pnpm gate` exits 0. (Main session runs science-fact-checker and docs-reviewer.)
