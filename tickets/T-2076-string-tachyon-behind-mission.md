---
id: T-2076
title: Tachyon stays clear of the mission line in tiny windows of the string game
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

Found by the reviews of T-2051. At 480x270 Tachyon rides partly behind the mission line in the middle of the game, so its
white words sit on yellow. Before T-2051 he was smaller and just below the line.

- In short windows he rests lower or is drawn smaller, so that at rest he does not reach the mission line.
- A pointer held on the string steers him slightly up and slows him by about 4%. Treat the span from the string to his
  resting centre as neutral.

## Acceptance

- [ ] A failing-first test: at 480x270 his resting picture does not overlap the mission line.
- [ ] A failing-first test: a pointer on the string does not steer. Up and Down still visibly move him at every tested size.
- [ ] The text panel keeps its top and height at every size.
- [ ] Before and after pictures at 480x270, 640x360 (normal and largest text) and 1280x720, opened and judged.

## Notes / DO NOT

- Do not change judging, the steering limit, wording, hit areas or focus order.
- `tachyonY()` is used only by a test since T-2051: remove it if that is still so.
