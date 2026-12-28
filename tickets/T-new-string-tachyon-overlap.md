---
id: T-new
title: Keep Tachyon from covering the friends on the last string
kind: task
status: draft
chapter: ch12
parent: T-1933
priority: low
size: S
model: sonnet
depends: [T-2051]
files: [src/game/minigames/string/StringGame.ts, src/game/minigames/string/StringGame.test.ts]
---

## Goal

In `game-ch12.game` the friends are now larger than the 2D Tachyon (radius 19 px against 27 px). Passing a
reached friend, or resting at the end, Tachyon covers the bottom of its ring and its lit bead. The short thread
between a ring and its bead is also hard to see.

- Tachyon reads as the hero next to the friends and does not hide which friends are reached.

## Acceptance

- [ ] A failing-first test: Tachyon does not cover a reached friend's lit bead, or a reason why it may.
- [ ] Before and after pictures at 1280x720, mid-play and won, opened and judged by the builder.

## Notes / DO NOT

- Existing tests fix `TACHYON_PX` and the lift of the first friend; do not loosen them.
- Do not change wording, rules, hit areas, focus order or text layout.
