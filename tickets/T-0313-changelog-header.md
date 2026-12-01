---
id: T-0313
title: CHANGELOG.md header matches the line merge.ts writes
kind: docs
status: draft
chapter: none
parent: T-0310
size: S
model: sonnet
depends: []
files: [CHANGELOG.md]
---
## Goal
The header of CHANGELOG.md documents `- YYYY-MM-DD T-NNNN <what> (<main path>)`, but merge.ts writes `- <what> (T-NNNN)` and most existing lines use that. Change the header to `- <what> (T-NNNN)`. (T-0310 could not do it: CHANGELOG.md was not in its files.)

## Acceptance
- [ ] Header format matches the lines merge.ts writes.
