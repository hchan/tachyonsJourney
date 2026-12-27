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
files: [src/story/chapters/ch07-a-planet-called-earth.ts, src/story/chapters/ch05-ch08-art.test.ts, src/story/chapters/ch05-ch07-outro.test.ts]
---

## Goal

In chapter 7 the Earth prop hangs above Tachyon while the `planet` backdrop fills the lower-right corner with a second blue and green world, so the chapter appears to show two Earths. Give the chapter a picture in which only one thing reads as Earth.

## Acceptance

- [ ] Pictures of chapter 7 before and after at 1280x720, opened and judged.
- [ ] A test that fails without the change.

## Notes / DO NOT

- Plan: use the existing `star-system` backdrop, as chapter 5 does, and keep the `earth` prop. If the picture looks wrong, stop and report what you saw instead of drawing a new backdrop.
- DO NOT change story text, facts or tags.
- Seen while building T-1959, which moved the backdrop planet and changed no story data.
- The trailer's title shot and chapters 6 and 8 also use the `planet` backdrop.
