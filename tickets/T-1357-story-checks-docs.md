---
id: T-1357
title: TESTING and AUDIENCE: table of story data checks
kind: docs
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: [T-1354]
files: [docs/TESTING.md, docs/AUDIENCE.md]
---
## Goal
TESTING.md only documents structure.test.ts. Add a table of each story rule (tags, ids, resolution, hints, blank text, shame words) and the test that enforces it, including kindCopy.test.ts. AUDIENCE.md says hint kindness is checked only by the dialogue-tone-editor agent but hints.test.ts and miniGameCopy.test.ts check it too; cite them.
