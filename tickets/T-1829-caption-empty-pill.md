---
id: T-1829
title: No empty blue pill at the top of the screen when no sound caption is showing
kind: bug
status: ready
chapter: all
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1818]
files: [src/game/ui/SoundCaption.ts, src/game/ui/SoundCaption.test.ts]
---
## Goal
The sound caption box keeps its padding and background when it has no words, so a small blue pill sits at the top of the stage between captions. Seen in the T-1816 screenshots of `ch08.fossils` at 960x540. Show the box only while it holds words.

## Acceptance
- [ ] Before the first caption, and after a caption clears, nothing is drawn. With a caption, it looks as it does now.
- [ ] A test that fails without the change, covering both states.
- [ ] Screenshots, captions on, normal and high contrast (`index.html` sets the high-contrast background with `!important`, so a background change alone will not hide the pill there).
- [ ] Gate green.

## Notes / DO NOT
- DO NOT use `display:none`, `hidden` or `visibility:hidden`: the box is a `role=status` live region, and hiding it can stop screen readers announcing the next caption. Zero opacity is safe.
