---
id: T-new
title: The ending choice screen opens with its question in view at the largest text
kind: bug
status: draft
chapter: ch12-you-found-me
parent: T-1933
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/ui/EndingChoicePanel.ts, src/game/ui/EndingChoicePanel.test.ts]
---

## Goal
`EndingChoicePanel` focuses the first option as the screen opens, and the browser scrolls to it. At 640x360 with the largest text this now leaves only the last line and a half of the question in view (scrolled 214px of a 284px box). T-1976 made the box shorter to leave the sound caption its line; before that it was scrolled 39px and the whole question showed. At 480x270 with the largest text the question was out of view before T-1976 too.

## Acceptance
- [ ] At 640x360 and 480x270 with the largest text, the screen opens with the heading and the start of the question in view.
- [ ] The first option still has keyboard focus.
- [ ] A test that fails without the change.

## Notes / DO NOT
- DO NOT change any wording, or remove the room T-1976 leaves for the caption (`SCREEN_CSS` in `SoundCaption.ts`).
