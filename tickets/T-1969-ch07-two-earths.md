---
id: T-1969
title: Stop chapter 7 showing two Earths
kind: bug
status: draft
chapter: ch07
parent: T-1933
priority: low
size: S
model: sonnet
depends: []
---

## Goal

In chapter 7 the Earth prop hangs above Tachyon while the `planet` backdrop fills the lower-right corner with a second blue and green world, so the chapter appears to show two Earths. Give the chapter a picture in which only one thing reads as Earth.

## Acceptance

- [ ] Pictures of chapter 7 before and after at 1280x720, opened and judged.
- [ ] A test that fails without the change.

## Notes / DO NOT

- Seen while building T-1959, which moved the backdrop planet and changed no story data.
- The trailer's title shot and chapters 6 and 8 also use the `planet` backdrop.
