---
id: T-1969
title: Stop chapter 7 showing two Earths
kind: bug
status: ready
chapter: ch07
parent: T-1933
priority: normal
size: S
model: sonnet
depends: [T-1959]
files: [src/story/chapters/ch07-a-planet-called-earth.ts, src/story/chapters/ch05-ch08-art.test.ts, src/story/chapters/ch05-ch07-outro.test.ts, src/three/stages/ChapterStage.test.ts, docs/THREE-BRIDGE.md, docs/story/CHAPTERS.md]
---

## Goal

In chapter 7 the Earth prop hangs above Tachyon while the `planet` backdrop fills the lower-right corner with a second blue and green world, so the chapter appears to show two Earths. Give the chapter a picture in which only one thing reads as Earth.

## Acceptance

- [ ] Pictures of chapter 7 before and after at 1280x720, opened and judged.
- [ ] A test that fails without the change.

## Notes / DO NOT

- Plan: keep the `earth` prop and use an existing backdrop. Render both `star-system` and `galaxies` for chapter 7, report the pictures, and finish with the one the main session picks. DO NOT draw a new backdrop.
- `ChapterStage.test.ts` expects at least 3 chapters on the `planet` backdrop; that becomes 2. Update the backdrop columns in the two docs to match.
- DO NOT change story text, facts or tags.
- Seen while building T-1959, which moved the backdrop planet and changed no story data.
- The trailer's title shot and chapters 6 and 8 also use the `planet` backdrop.
