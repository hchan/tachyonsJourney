---
id: T-1965
title: The Next button on the fact card follows the text size
kind: bug
status: draft
chapter: all
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/scenes/ResultScene.ts, src/game/scenes/ResultScene.test.ts]
---

## Goal
The Next / Continue button under a fact card sets no font size, so it keeps the browser's small default. With the largest text the button box grows but its label stays much smaller than the card text and the Menu label (seen in headless Chrome at 1280x720 and 640x360 while building T-1961).

## Acceptance
- [ ] The button label follows the text size setting; a test fails without the change.
