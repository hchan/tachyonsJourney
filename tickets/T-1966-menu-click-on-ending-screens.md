---
id: T-1966
title: The Menu button can be clicked on the chapter 12 choice and ending screens
kind: bug
status: draft
chapter: ch12
parent: T-1961
priority: high
size: M
model: sonnet
depends: [T-1961]
files: [src/game/scenes/EndingChoiceScene.ts, src/game/scenes/EndingChoiceScene.test.ts, src/game/scenes/EndingScene.ts, src/game/scenes/EndingScene.test.ts]
---

## Goal
The same bug as T-1961, on two more screens. Each has a full-window root with `z-index: 10`, added after the Menu button, so it covers the button.

## Evidence (headless Chrome, real mouse click at the Menu button's centre)
- Choice screen (`EndingChoiceScene`): the click opens nothing at 1280x720 with normal and largest text, and at 640x360 with largest text. Setting that root to `z-index: 9` in the page alone made the click open the pause menu at all three.
- Ending screen (`EndingScene`): the click opens nothing at 1280x720 with normal text (`elementFromPoint` returns the "The ending" section). No fix was tried there.

## Acceptance
- [ ] A mouse click on Menu opens the pause menu on the choice screen and on the ending screen.
- [ ] A test for each scene that fails without the change.
