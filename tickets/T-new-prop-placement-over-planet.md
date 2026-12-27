---
id: T-new
title: Keep story props clear of the planet backdrop
kind: bug
status: draft
chapter: all
parent: T-1933
priority: low
size: S
model: sonnet
depends: []
files: [src/three/stages/ChapterStage.ts, src/three/stages/ChapterStage.test.ts]
---

## Goal

Seen at 1280x720 while building T-1939: the big planet backdrop sits behind the right-hand prop slot. In chapter 6 the black hole is drawn on top of it, in chapter 7 the Earth prop almost touches it, and in chapter 8 the oak tree looks as if it floats in front of it. The acorn is high in the sky although its slot is named `ground`.

## Acceptance

- [ ] A test that fails without the change: no prop's screen box overlaps the planet backdrop's disc in any chapter.
- [ ] Before and after screenshots of chapters 6, 7 and 8 at 1280x720.

## Notes / DO NOT

- DO NOT change prop shapes, rules, wording or text layout.
