---
id: T-2064
title: The moon in Molly's climb stays clear of the Mission line at the largest text
kind: bug
status: ready
chapter: ch08
parent: T-1933
priority: low
size: S
model: sonnet
depends: [T-2049]
files: [src/game/minigames/platformer/PlatformerGame.ts, src/game/minigames/platformer/PlatformerGame.test.ts]
---

## Goal

In `game-ch08.game` at the largest text size and 1280x720, the cream moon sits behind the first word of the Mission line,
so some of its white letters are hard to read. Seen while building T-2049; the moon and the text were not changed there.

## Acceptance

- [ ] A test that fails while the moon overlaps the band the Mission line uses at the largest text.
- [ ] Before and after pictures at 1280x720 with the largest text, opened and judged by the builder.

## Notes / DO NOT

- Move or dim the moon; do not change wording or text layout.
