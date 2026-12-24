---
id: T-1862
title: The title screen clears an old error on the next try
kind: bug
status: ready
chapter: all
parent: none
priority: low
size: S
model: sonnet
depends: []
files: [src/game/scenes/TitleScene.ts, src/game/scenes/TitleScene.test.ts]
---
## Goal
If Settings, Explore, Fact book, Credits or Chapters fails to load, the title screen shows an error. A later try that works leaves the old error showing, and a second failure sets the same text again, which a screen reader may not announce. Clear the message when a new try starts.

## Acceptance
- [ ] A test that fails first: fail, then open successfully, and the status is empty.
- [ ] A test that failing twice empties the status before setting it again.
- [ ] All five buttons behave the same.
- [ ] Gate green.

## Notes / DO NOT
- DO NOT change any wording or the button layout.
