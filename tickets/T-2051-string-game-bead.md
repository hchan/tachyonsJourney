---
id: T-2051
title: The string game loses the stray half-disc and its friends get bigger
kind: task
status: ready
chapter: ch12
parent: T-1933
priority: normal
size: S
model: sonnet
depends: []
files: [src/three/stages/StringStage.ts, src/three/stages/StringStage.test.ts, src/game/minigames/string/StringGame.ts, src/game/minigames/string/StringGame.test.ts, src/game/minigames/string/beads.ts]
---

## Goal

In `game-ch12.game` a white half-disc sticks out of the large Tachyon. It is almost certainly the rider bead of
`StringStage.ts` at progress 0 (HALF_LENGTH 5.5, ORB_X 6): confirm it first. The friends on the 2D string are too small to know.

- The bead starts clear of Tachyon's face and ends clear of Tera's, or is not shown while it would touch one.
- Draw the friends larger, without overlapping each other, the text or the controls.

## Acceptance

- [ ] A failing-first test: the bead never overlaps either orb at any progress from 0 to 1.
- [ ] Friends are at least 1.4 times larger at 1280x720 and never overlap at any tested size.
- [ ] High contrast (white outline on waiting friends) and mid-game switching still work.
- [ ] Disposal and restart tests still pass.
- [ ] Before and after pictures at 1280x720, 640x360 and 480x270, plus largest text and high contrast at 1280x720, opened and judged by the builder.

## Notes / DO NOT

- Do not change wording, rules, hit areas, focus order or text layout. Do not loosen an assertion.
- From the T-2044 review: Molly's ear tips cross the reached ring (`StringGame.ts`, radius 23, ears about 26 px out). Make
  the ring clear them.
