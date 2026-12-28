---
id: T-2085
title: The story planet rises above a tall story box
kind: bug
status: ready
chapter: all
parent: T-1933
priority: normal
size: S
model: sonnet
depends: [T-2086]
files: [src/three/stages/ChapterStage.ts, src/three/stages/ChapterStage.test.ts, src/three/stages/backdrops.ts, src/three/stages/backdrops.test.ts]
---

## Goal

T-2086 lifts the cast above the story box in small windows and with large text, but the planet backdrop stays where it
is. In `ch06.donum` at 480x270 with the largest text, Donum is hidden behind the box while the line introduces it; at
640x360 with the largest text only its top edge shows. The planet is also mostly hidden in `ch06.star`, `ch08.intro` and
`ch08.home` at those sizes.

When `frame()` lifts the picture, move the planet up too (smaller if need be), so most of it shows above the box, to the
right of the cast and clear of the Menu button.

## Acceptance

- [ ] A failing test first: with a tall box, at least two thirds of the planet's height is above it, and it does not
      overlap the cast, the props or the Menu button.
- [ ] When the usual picture is clear of the box, the planet is exactly where it is now, also after going there and back.
- [ ] The stars and the other backdrops do not move, and no edge of the sky shows.
- [ ] Before and after pictures of the four beats at 480x270 and 640x360, normal and largest text, and at 1280x720.
- [ ] Memory returns to baseline (existing tests stay green).

## Notes / DO NOT

- Confirm first which object in the backdrop is the planet, and whether it can move apart from the stars.
- No change to the box, wording, cast sizes at normal size, or the title and trailer planets.
- If it needs a file not listed, stop and report.
