---
id: T-1873
title: Enter on a fact card must not press the next screen's button
kind: bug
status: ready
chapter: all
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/scenes/ResultScene.ts, src/game/scenes/ResultScene.test.ts]
---
## Goal
The key handler in `ResultScene` moves to the next card on an Enter or Space keydown, when the card's button is not focused, and does not call `preventDefault`. When that keydown starts the next scene and the scene focuses a button, Chrome sends the Enter `keypress` to that button and clicks it. T-1859 saw this on the last fact card before the Big Bang, whose Skip now has its own guard. Other screens that focus a button after a fact card have not been checked.

## Acceptance
- [ ] A test that fails first: an Enter keydown that advances a card has its default action cancelled.
- [ ] Checked in headless Chrome with real key events: Enter pressed on the last card, with focus on the page body, does not press a button on the next screen.
- [ ] Gate green.

## Notes / DO NOT
- DO NOT cancel keys when another dialog (pause menu, settings) holds focus: its buttons need them.
