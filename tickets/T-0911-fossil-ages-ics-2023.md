---
id: T-0911
title: Recheck two fossil period dates against the current ICS chart
kind: task
chapter: ch08
parent: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/core/fossilLayers.ts, src/core/fossilLayers.test.ts, docs/SCIENCE-NOTES.md]
---
## Goal
`FOSSILS` in `src/core/fossilLayers.ts` says its dates come from ICS chart v2023, but two values match older editions: the Cambrian end (485.4, v2022/10) and the Early Permian end (272.95, v2018). Check every `periodMya` against the current ICS chart (stratigraphy.org), update any value that differs, keep the `source` text true, and update rows SN-064 and SN-065 in `docs/SCIENCE-NOTES.md` and any test that pins the numbers. Newer editions shift these by under 2 million years, so the game's ordering must not change.
## Acceptance
- [ ] Each `periodMya` matches the cited chart edition, and `source` names that edition.
- [ ] SN-064 and SN-065 agree with the code.
- [ ] `corepack pnpm gate` exits 0.
