---
id: T-2118
title: Two story scenes match their words (chapters 1 and 7)
kind: art
status: ready
chapter: none
parent: T-1933
priority: normal
size: S
model: sonnet
depends: []
files: [src/story/chapters/ch01-she-said-yes.ts, src/story/chapters/ch07-a-planet-called-earth.ts, src/story/chapterArt.test.ts]
---

## Goal

"Earth rolled gently into place" (`ch07.settled`) shows distant galaxies and no Sun, so nothing looks settled. In
`ch01.apart` Tachyon has just lost Tera and is still smiling. Fix both with art the game already has.

## Acceptance

- [ ] `ch07.settled` moved to its own ticket (2026-12-28): with `star-system` the Sun was hidden exactly behind Tachyon. Chapter 7 looks unchanged here.
- [ ] `ch01.apart` gives Tachyon the `sad` mood. `ch01.bang` is unchanged.
- [ ] The staging and mood tables in `chapterArt.test.ts` name both, and fail before the change.
- [ ] Before and after pictures of both beats at 1280x720 and 640x360, and in high contrast.

## Notes / DO NOT

- Art fields only. No story words, facts, ids or tags change.
- If Earth hides the Sun or sits badly on the rings, report it with a picture; do not edit the stage or backdrops.
