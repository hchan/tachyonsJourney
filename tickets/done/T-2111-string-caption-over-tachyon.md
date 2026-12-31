---
id: T-2111
title: Tachyon steered fully up passes under the string game's sound caption
kind: bug
status: dropped
chapter: ch12
parent: T-1933
priority: low
size: S
model: sonnet
depends: [T-2096]
files: [src/game/minigames/string/StringGame.ts, src/game/minigames/string/StringGame.test.ts]
---

## Goal

In the chapter 12 string game, Tachyon steered fully up near the middle of the string goes under the sound caption
while a caption is showing. Measured while building T-2096, with the longest caption ("A bright rising chime"), in CSS
px of the window, over every point of the string and every phase of the sway:

| Window, text size | Overlap depth | String progress |
| --- | --- | --- |
| 641x361 normal | 22.4 | 0.35 to 0.65 |
| 800x450 normal | 22.4 | 0.37 to 0.63 |
| 1280x720 normal | 27.2 | 0.39 to 0.61 |
| 1280x720 large | 34 | 0.37 to 0.63 |

680, 720 and 768px wide at normal text are the same kind of overlap. At 480x270 the caption sits above the mission line
and he does not reach it.

## Acceptance

- [ ] A failing-first test, or a measured before and after, at these sizes: a showing caption does not lie across him.
- [ ] Up and Down still move him visibly, and he does not cover the mission words.

## Notes / DO NOT

- The caption is shared by every game and shows only briefly, on a sound cue. Decide whether this matters first.

## Dropped

2026-12-31: The caption is brief and he passes under only part of it, only when steered fully up. The caption is shared by every game. Accepted.
