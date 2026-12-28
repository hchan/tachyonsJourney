---
id: T-2062
title: Give Molly's burrow a bigger door and make the web cheaper to draw
kind: task
status: ready
chapter: ch08
parent: T-1933
priority: low
size: S
model: sonnet
depends: [T-2052]
files: [src/three/assets/propLooks.ts, src/three/assets/propLooks.test.ts, src/three/stages/ChapterStage.test.ts, src/three/stages/allStages.contract.test.ts]
---

## Goal

Small points from the two reviews of T-2052.

- The burrow door is about half as wide as Molly, so she looks too big for her home. Make the door and its frame larger and
  move the window to suit. Add a step or a patch of bare earth, and tidy the pale sliver under the door and the two lumps on top.
- The glowing web of the cosmic string went from about 33,000 to about 80,000 vertices. Use fewer segments for its glows.
  The burrow window's bars are also finer than they need to be.

## Acceptance

- [ ] The door is at least as wide as Molly's body in `ch08.home` at 1280x720.
- [ ] The cosmic string has at most 45,000 vertices and looks the same in pictures at device scale 1 and 2.
- [ ] The memory tests cover the `burrow` and `acorn-tree` props: memory returns to its earlier value.
- [ ] Before and after pictures at 1280x720, 640x360 and in high contrast, opened and judged by the builder.

## Notes / DO NOT

- Keep Molly, the oak and the acorn where they are. No new image files.
