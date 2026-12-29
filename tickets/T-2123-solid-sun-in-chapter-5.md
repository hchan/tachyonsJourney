---
id: T-2123
title: A bright solid Sun in the star-system backdrop
kind: art
status: ready
chapter: ch05
parent: T-1933
priority: normal
size: S
model: sonnet
depends: [T-2120, T-2122]
files: [src/three/stages/backdrops.ts, src/three/stages/backdrops.test.ts, src/three/stages/endingBackdrops.ts, src/three/stages/endingBackdrops.test.ts, docs/THREE-BRIDGE.md]
---

## Goal

In `star-system` the Sun fades in and out, so it mixes with the dark sky into a muddy grey and stars show through its
face. T-2122 solved this for `sun-aside`: a solid Sun, a slowly breathing halo behind it, and stars drawn first. Give
`star-system` the same Sun, in the same place and size.

## Acceptance

- [ ] In `ch05.intro` the Sun is bright and warm, with no star on its face; the orbit rings do not change.
- [ ] The Big Freeze ending still dims the Sun and its halo to its present level, smoothly, and the trailer still works.
- [ ] Before and after pictures of `ch05.intro` at 1280x720 and 640x360, and of the Big Freeze ending early and late.
- [ ] A test pins the solid Sun, the halo behind it and the draw order, and fails before the change.

## Notes / DO NOT

- No `EndingScene.ts` or `ChapterStage.ts` edits; if the ending cannot dim a solid Sun without that, stop and report.
- `sun-aside` does not change.
