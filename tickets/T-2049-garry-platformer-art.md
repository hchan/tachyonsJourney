---
id: T-2049
title: Garry is easy to see in his climb, and his way out is in view
kind: task
status: ready
chapter: ch03
parent: T-1933
priority: high
size: M
model: sonnet
depends: []
files: [src/game/minigames/platformer/PlatformerGame.ts, src/game/minigames/platformer/PlatformerGame.test.ts]
---

## Goal

In `game-ch03.game` Garry is about 26 px high with an unreadable face, his purple is close to the brown behind him, and the
goal window is cut off at the top of the screen.

- Draw Garry clearly larger with a light rim or halo, at least 3:1 against what is behind him.
- Keep the physics body, jumps and platforms unchanged; feet still meet the platform tops.
- The goal window is drawn whole whenever the goal is on screen, and a hint of its light shows where to go when it is not.
- Molly's climb in chapter 8 uses the same file: it must look as good or better.

## Acceptance

- [ ] Body size, jump, camera limits and level data are unchanged.
- [ ] A test for the drawn size against the body, and for the feet line.
- [ ] Measured contrast of Garry against the darkest and lightest nearby background is at least 3:1.
- [ ] High contrast still switches mid-game; nothing is left after two restarts.
- [ ] Frame rate measured old and new back to back: no more than 5 fps slower in software drawing, both chapters.
- [ ] Before and after pictures at 1280x720, 640x360 and 480x270, plus largest text and high contrast at 1280x720, opened and judged by the builder.

## Notes / DO NOT

- T-2041 edits the same file: never run both at once.
- Do not change wording, rules, hit areas, focus order or text layout. Do not loosen an assertion.
- From the T-2044 review: in high contrast Molly's ears pass the ring drawn round her (`PlatformerGame.ts`, ring radius 14,
  ears about 16 px from her centre). Make the ring clear them, without changing what counts as a hit.
