---
id: T-1749
title: Cast glyph draws without allocating per frame
kind: task
status: ready
chapter: none
parent: none
priority: low
size: S
model: sonnet
depends: []
files: [src/game/minigames/castGlyph.ts, src/game/minigames/castGlyph.test.ts]
---
## Goal
`drawCastGlyph` builds a new `xs` array on every call (once per frame). Draw the eyes through a small helper (for example `drawEye(g, ex, eyeY, r)`) with no array. The drawing must stay exactly the same.

## Acceptance
- Pure refactor, so instead of fails-first: first write a test (create `castGlyph.test.ts` if it does not exist, and add a line to docs/TESTING.md only if the file is new — if so, STOP and ask, because docs/TESTING.md is not in files) that records every `fillStyle`/`fillCircle`/`fillRect`/`strokeCircle` call on a fake Graphics for one-eyed and two-eyed looks, with blush and with acorn. Commit-order: it must pass on the old code and on the new code, unchanged.
- Gate green.
