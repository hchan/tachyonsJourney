---
id: T-2096
title: Tachyon steered fully up touches the mission line at 480x270 with normal text
kind: bug
status: ready
chapter: ch12
parent: T-1933
priority: low
size: S
model: sonnet
depends: [T-2089, T-2093, T-2105]
files: [src/game/minigames/string/StringGame.ts, src/game/minigames/string/StringGame.test.ts]
---

## Goal

At 480x270 with normal text, Tachyon steered fully up overlaps the bottom of the mission line by about 3.5 CSS px.
There is no room there to move him 5 CSS px up and down without making him smaller than the waiting friends. Measured
while building T-2089. At this size the mission line also lies across the string itself.

## Acceptance

- [ ] A failing-first test: at this size, fully steered up, his picture does not cover the mission words.
- [ ] Up and Down still move him visibly, and layouts at the other tested sizes do not change.

## Notes / DO NOT

- Measure again first: T-2092, T-2098 and T-2105 have since moved the mission line and the sound caption. If nothing is
  covered any more, stop and report instead of changing code.
- T-2105 may let Tachyon, steered fully up at mid-string, pass under the sound caption at 641 to 800px wide (normal
  text) and 1280px (large text). Measure it and report it; do not fix it here.
- The fix probably needs the string or the mission line to move, not a smaller Tachyon. Check what T-2093 changed first.
