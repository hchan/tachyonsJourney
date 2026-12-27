---
id: T-1963
title: The 3D background lowers its resolution when frames run slow
kind: feature
status: ready
chapter: all
parent: T-1933
priority: high
size: M
model: sonnet
depends: [T-1935, T-1936]
files: [src/three/ThreeHost.ts, src/three/ThreeHost.test.ts, src/three/renderScale.ts, src/three/renderScale.test.ts]
---

## Goal

The richer 3D art is smooth on a real graphics chip but slow where Chrome draws in software, as some old school and family computers do. Measured headless at 1280x720 on 2026-12-27, before and after the new art:

| Screen | Before | After |
|---|---|---|
| Title | 54 fps | 19 fps |
| Chapter 1 story | 60 fps | 11 fps |
| Chapter 2 story | 59 fps | 28 fps |
| Chapter 3 story | 60 fps | 24 fps |
| Chapter 12 story | 53 fps | 20 fps |

The "after" run was made on a busier laptop, so part of the drop may be load. On an Apple M4 Pro graphics chip every one of these ran at 60 both times. Script time per frame barely changed, so the cost is most likely filling pixels.

When frames stay slow, draw the 3D canvas at a lower resolution (in steps, down to about half) and let CSS scale it up. The art is soft, so this should be hard to notice.

## Acceptance

- [ ] Pure rule in `renderScale.ts` with tests: frame times in, resolution step out. It ignores single long frames, time in a hidden tab and the first moments of a scene; it steps down after a sustained slow spell, and does not flip back and forth.
- [ ] `ThreeHost` applies it through the existing `sync()` path; the canvas keeps its place and CSS size. The learnt step carries over to the next scene.
- [ ] Fast computers never leave full resolution. Nothing changes when no stage is shown.
- [ ] Before and after frame rates for the five screens in software drawing, taken back to back at similar load, and pictures at the lowest step opened and judged.
- [ ] Tests that fail without the change; `renderer.info.memory` tests still pass; gate green.

## Notes / DO NOT

- DO NOT change any art, add a setting, add a second renderer, or touch the Phaser canvas.
- Changing the renderer's size clears its canvas: draw in the same frame so nothing blinks.
