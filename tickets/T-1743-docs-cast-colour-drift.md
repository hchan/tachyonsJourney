---
id: T-1743
title: Docs - Ingrid and Molly colours match the code
kind: docs
status: ready
chapter: all
parent: none
priority: low
size: XS
model: sonnet
depends: [T-1730]
files: [docs/art/GPU-ART.md, docs/art/STYLE-BIBLE.md]
---
## Goal
docs-reviewer after T-1730 found three places where the docs no longer match the code:
1. `docs/art/GPU-ART.md` (about line 25) still says "Ingrid deep red-orange (infrared)". Change it to "Ingrid warm orange `#E08A2E` (infrared)".
2. `docs/art/STYLE-BIBLE.md` (about line 68): shorten the sentence to "Ingrid's body is warm orange `#E08A2E` (as in `castLooks.ts`), clear of large saturated red."
3. `docs/art/STYLE-BIBLE.md` (about line 27): Molly's colour is `#A8763E` there, but `src/three/cast/castLooks.ts` has `0x9c6b3c`. Change the table to `#9C6B3C`.

Check each value in `src/three/cast/castLooks.ts` before writing it.

## Acceptance
- `grep -rn "red-orange\|A8763E\|C8501C" docs/` finds nothing.
- pc-secrets, test and lint all pass.
