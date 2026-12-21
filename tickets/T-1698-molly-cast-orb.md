---
id: T-1698
title: Molly gets a cast orb and appears in chapter 8
kind: code
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1697]
files: [src/three/cast/castLooks.ts, src/three/cast/castLooks.test.ts, src/story/chapters/ch08-dinosaurs-to-mammals.ts, src/story/chapters/ch05-ch08-art.test.ts, docs/story/CAST.md, src/story/chapterArt.test.ts, src/story/chapters/ch06-ch08-outro.test.ts]
---
## Goal
Molly speaks in chapter 8 (lines 66 and 81) but has no cast id, so she is never on stage. Add `molly` to `CAST_IDS` in `castLooks.ts` with a warm brown body, the usual eyes and blush, and `phaseMs: 4300` (distinct from the others). Add `'molly'` to ch08's `art.cast` (line 157). Update the pinned ch08 art test. In `docs/story/CAST.md` line 3, replace "six cast ids" with the real list (tachyon, tera, harry, helen, garry, garry-green, ingrid, molly) and mark Molly's art as the orb look.

## Acceptance
- [ ] Fails first: castLooks test expects `molly`, ch08 art test expects her in the cast.
- [ ] three-disposal-reviewer finds no leak; `corepack pnpm test`, typecheck, lint and depcruise pass.

## Notes / DO NOT
- No story text changes. No saturated red.
