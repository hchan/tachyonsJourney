---
id: T-2122
title: Show Earth settling beside a visible Sun at the end of chapter 7
kind: art
status: ready
chapter: ch07
parent: T-1933
priority: normal
size: M
model: sonnet
depends: []
files: [src/three/stages/backdrops.ts, src/three/stages/backdrops.test.ts, src/story/chapterArt.test.ts, src/story/chapters/ch07-a-planet-called-earth.ts, docs/THREE-BRIDGE.md]
---

## Goal

`ch07.settled` says Earth rolled into place, not too hot and not too cold, but shows far-off galaxies. T-2118 tried the
`star-system` backdrop: its Sun is at the centre, exactly behind a lone Tachyon, so Tachyon looked like the Sun.
Add a new backdrop id, `sun-aside`, with the Sun and its orbit rings centred well to one side, and use it for this beat.

## Acceptance

- [ ] The Sun reads as a Sun, clear of Tachyon, Earth, the caption box and the Menu button, at 1280x720 and 640x360.
- [ ] An orbit ring passes by or through Earth at 1280x720, so it looks settled in an orbit.
- [ ] `ch07.settled` uses the new backdrop; the staging row in `chapterArt.test.ts` failed first.
- [ ] `backdrops.test.ts` covers the new id, including disposal; the table in `docs/THREE-BRIDGE.md` names it.
- [ ] Before and after pictures at 1280x720, 640x360, high contrast and deviceScaleFactor 2.

## Notes / DO NOT

- Do not change `star-system`: chapter 5, the trailer and the Big Freeze ending use it.
- No `ChapterStage.ts` edits. Earth hangs above Tachyon at 1280x720 and moves to the left of Tachyon at 640x360.
- No story words or facts change.
