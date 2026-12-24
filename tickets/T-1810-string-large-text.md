---
id: T-1810
title: The string game text is readable over the stars and clear of the mission line
kind: bug
status: ready
chapter: ch12
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1812]
files: [src/game/minigames/string/StringGame.ts, src/game/minigames/string/StringGame.test.ts]
---
## Goal
Found by `corepack pnpm qa textmax --local` (T-1801), Text size largest.

In `ch12.game`, at 1280x720, as it opens, the mission line is printed over the first line of the note ("A cosmic string would be a thread of energy, ...").

Also, at normal text size, the text block at the bottom has no backing (`buildDom()`), so stars and the blue Tachyon ball show through it. Measured in a real headless browser, normal and high contrast: the lowest contrast is 1.61 for the intro, 1.45 for the how-to line and 1.61 for the message, against a target of 4.5. Give the block a dark, mostly opaque backing, as the other panels have. It must not hide the string or the beads, and it must let pointer events through to the canvas as now.

## Acceptance
- [ ] The backing alone keeps white text at 4.5:1 or more over a white star, shown by a test on its colour and opacity.
- [ ] At largest text, 1280x720 and 1024x768, the note starts below the mission line, checked by screenshot.
- [ ] A test that fails without the change.
- [ ] `corepack pnpm qa textmax --local` reports nothing for this game once its line in `KNOWN` is taken out by hand. Undo that edit before committing: T-1814 clears the list.
- [ ] Gate green.
