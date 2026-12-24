---
id: T-1861
title: Each dialogue line opens at its first word
kind: bug
status: ready
chapter: all
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/ui/DialogueBox.ts, src/game/ui/DialogueBox.test.ts]
---
## Goal
At the largest text in a short window, a long dialogue line scrolls inside its box. Nothing resets that scroll, so after the player scrolls down to finish one line, the next can open with its first words out of view. Start every line at the top.

## Acceptance
- [ ] A test that fails first: scroll the box, advance, and `scrollTop` is 0.
- [ ] Tests that finishing a line that is still typing does not move the scroll, and that a line repeated after an interruption also starts at the top.
- [ ] Screenshots at 640x360 and the largest text, with a long line followed by another.
- [ ] Gate green.

## Notes / DO NOT
- DO NOT change any wording or the typing speed.
