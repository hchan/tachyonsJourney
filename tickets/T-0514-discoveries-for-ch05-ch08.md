---
id: T-0514
title: Discoveries for ch05-ch08
kind: content
status: ready
chapter: all
parent: T-0466
priority: normal
size: S
model: sonnet
depends: []
files: [src/story/discoveries.ts, src/story/discoveries.test.ts]
---
## Goal
Add four entries, each linked to an existing chapter fact. Suggested: Mayor and Queloz 1995, first planet around a Sun-like star (`ch05.fact.zone`). Ingenhousz 1779, plants make oxygen in light (`ch06.fact.photosynthesis`). Patterson 1956, Earth's age (`ch07.fact.earth`). Alvarez 1980, the iridium layer (`ch08.fact.extinctions`). Raise the size limit from 11-13 to 11-16.
## Acceptance
- [ ] The test asserts a discovery for every chapter from ch05 to ch08, and fails without the change.
## Notes / DO NOT
The file header says it matches SN-006 in `docs/SCIENCE-NOTES.md`. Leave `docs/` alone and file a `T-new` follow-up to update that note.
