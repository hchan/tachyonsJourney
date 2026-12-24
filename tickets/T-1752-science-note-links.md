---
id: T-1752
title: Link story facts to science-note rows
kind: feature
status: ready
chapter: none
parent: none
priority: normal
size: M
model: sonnet
depends: []
files: [src/story/scienceNoteLinks.ts, src/story/scienceNoteLinks.test.ts, docs/SCIENCE-NOTES.md, docs/TESTING.md]
---
## Goal
`docs/SCIENCE-NOTES.md` marks the fact-to-note link as `(planned)`; only chapter 10 is linked. Without touching the shared `types.ts`, add a pure map `scienceNoteLinks: Record<factId, 'SN-NNN'>` in `src/story/scienceNoteLinks.ts`, covering every fact that has a matching note row in the doc. Add note rows only where the doc already describes the fact; do not invent science.

## Acceptance
- Fails first: a test fails on a fact id that does not exist in the chapter registry, a note id missing from the doc table, or a note tier that does not match the fact's tag (`established`/`best-idea`/`what-if`).
- Update the `(planned)` line in SCIENCE-NOTES.md to describe the map; add the new test file to docs/TESTING.md.
- Gate green including build.

## Notes / DO NOT
- No edits to chapter files or `types.ts`. If a tag mismatch shows up, report it in followups; do not change the fact.
