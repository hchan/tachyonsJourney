---
id: T-1563
title: docs/story/CHAPTERS.md matches the chapter data
kind: docs
chapter: all
status: ready
priority: low
size: S
model: sonnet
parent: none
depends: []
files: [docs/story/CHAPTERS.md, src/story/chaptersDoc.test.ts]
---
## Goal
CHAPTERS.md line 7 and the families table leave out merge-chain, line-match, layer-sort and force-push. The ch02, ch04, ch08 and ch09 rows each name only one game. The how-to-play table has no rows for the extra games (kitchen, barcode, fossils, force). Hand-edit the doc to match the data.
## Acceptance
- Fails first: a new chaptersDoc.test.ts checks that every family used in `CHAPTERS` is in the families table, and that every howToPlay string (extra games included) appears word for word.
- The gate is green.
