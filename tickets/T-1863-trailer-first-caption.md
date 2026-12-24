---
id: T-1863
title: The trailer announces its first caption
kind: bug
status: ready
chapter: all
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1859]
files: [src/game/scenes/setpieces/TrailerScene.ts, src/game/scenes/setpieces/TrailerScene.test.ts]
---
## Goal
The trailer adds its live region and fills it in the same step, so a screen reader can miss the first caption. `DialogueBox.ts` already avoids this by filling its region a moment later. Do the same here.

## Acceptance
- [ ] A test that fails first: the caption is empty straight after `create()` and filled a tick later.
- [ ] A test that leaving the scene first cancels the timer, across two restarts.
- [ ] Gate green.

## Notes / DO NOT
- DO NOT change any wording, or make the caption appear noticeably later.
