---
id: T-0525
title: ch05 uses the star-system backdrop
kind: art
status: ready
chapter: ch05
size: S
model: sonnet
priority: low
parent: T-0466
depends: [T-0524]
files: [src/story/chapters/ch05-goldilocks-zone.ts, src/story/chapters/ch05-ch07-outro.test.ts, src/story/chapterArt.test.ts]
---
## Goal
Change ch05's `art.backdrop` from `galaxies` to `star-system`, and add the new id to the backdrop list in `chapterArt.test.ts`.
## Acceptance
- [ ] The updated tests pass, and `storyStage` mounts the new backdrop.
## Notes
OWNER: should ch07 use it too?
