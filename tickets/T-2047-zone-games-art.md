---
id: T-2047
title: The two zone games show a soft band round the star, with Tachyon in chapter 7
kind: task
status: ready
chapter: ch07
parent: T-1933
priority: high
size: M
model: sonnet
depends: []
files: [src/game/minigames/zone/ZoneBandGame.ts, src/game/minigames/zone/ZoneBandGame.test.ts]
---

## Goal

`game-ch07.game` and `game-ch05.game` draw the just-right zone as a flat teal box. The chapter 7 mission names Tachyon, who
is not on screen. The steam looks like grey smudges and the snowflakes look like typed asterisks.

- Paint the zone as a soft curved band, part of a ring round the star, warm on the near side and icy on the far side. The
  exact scoring edges must still be readable, as in the live edge marks now.
- Chapter 7 (mode `push`): draw Tachyon through `castGlyph.ts` (use it, do not edit it) beside Earth on the side he pushes from.
- Steam: two or three soft white curls. Ice: small rounded six-armed flakes. Neither may cover the planet's face.
- Draw Earth larger if it can be done without changing the judged position or the edges.

## Acceptance

- [ ] The band's painted edges match the judged edges at normal and "Try it easier" widths (test).
- [ ] Tachyon appears in `push` mode only and follows Earth from play state, not per-frame increments.
- [ ] High contrast keeps its plain, clear drawing and still switches mid-game.
- [ ] No extra pictures or textures after two restarts and shutdown.
- [ ] Frame rate measured old and new back to back: no more than 5 fps slower in software drawing.
- [ ] Before and after pictures at 1280x720, 640x360 and 480x270, plus largest text and high contrast at 1280x720, opened and judged by the builder.

## Notes / DO NOT

- Colour never carries the zone alone. Bake still art through `stillArt.ts` (do not edit it).
- Do not change wording, rules, hit areas, focus order or text layout. Do not loosen an assertion.
