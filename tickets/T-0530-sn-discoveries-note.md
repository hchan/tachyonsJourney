---
id: T-0520
title: Update SCIENCE-NOTES SN-006/SN-042 for 15 discoveries
kind: docs
status: draft
chapter: all
parent: T-0466
priority: low
size: S
model: sonnet
depends: [T-0514]
files: [docs/SCIENCE-NOTES.md]
---
## Goal
`src/story/discoveries.ts` now has 15 entries (T-0514 added Ingenhousz 1779, Patterson 1956, Alvarez 1980, Mayor and Queloz 1995). Update the SN-042 row in `docs/SCIENCE-NOTES.md` (and the `discoveries.ts` header note that points at SN-006) so the count, date range (1779 to 2018) and sources match. Add a row per new entry with its source and check date.
## Acceptance
- [ ] SN rows describe all 15 entries; docs/README.md index updated if needed.
## Notes / DO NOT
Docs describe only what exists. Do not touch src/.
