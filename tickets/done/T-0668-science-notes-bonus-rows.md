---
id: T-0668
title: Add spectral line and fossil age rows to docs/SCIENCE-NOTES.md
kind: docs
status: dropped
chapter: all
parent: T-0448
priority: low
size: S
model: sonnet
depends: []
files: [docs/SCIENCE-NOTES.md]
---
## Goal
T-0663 pinned `LINE_REFERENCES` (src/core/spectralLines.ts) and the fossil `period`/`periodMya`/`source` fields (src/core/fossilLayers.ts) to sources. Add matching rows to docs/SCIENCE-NOTES.md once T-0649 has landed, copying those sources.
## Acceptance
- [ ] Every line and fossil row appears in the notes with its source and fact tag.

## Notes
Superseded by T-1022 (T-0649 never existed).

- 2026-12-20: depends cleared; T-0649 never existed in any branch (tickets:lint warning).
