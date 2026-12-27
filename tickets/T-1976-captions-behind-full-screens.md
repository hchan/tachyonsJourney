---
id: T-1976
title: Sound captions can be read over the full-window screens
kind: bug
status: ready
chapter: all
parent: T-1933
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/ui/SoundCaption.ts, src/game/ui/SoundCaption.test.ts, src/game/ui/EndingChoicePanel.ts, src/game/ui/EndingChoicePanel.test.ts]
---

## Goal
A sound caption sits at `z-index: 4`, under the full-window dimmed screens: the chapter 12 choice and ending screens (`z-index: 9` since T-1966, 10 before) and the fact card screen (9). A caption that shows there is very faint, so a child who needs captions cannot read it. Seen in T-1966 pictures, where "A soft click" is barely visible above the question.

## Acceptance
- [ ] A caption is readable over the choice screen, the ending screen and a fact card.
- [ ] It does not cover Menu, the screen's heading or a button, at 1280x720 and at 640x360 with the largest text, and it never takes a click.
- [ ] A test that fails without the change.

## Notes / DO NOT
- DO NOT change caption wording or the live region.
- Added 2026-12-27: the room left for the caption made the choice screen open past most of its question at 640x360 with the largest text, because the first option takes focus and the browser scrolls to it. Fixed here: it opens with the heading and the start of the question in view, and the first option still has focus.
