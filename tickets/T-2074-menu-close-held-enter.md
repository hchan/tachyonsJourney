---
id: T-2074
title: An Enter held on Resume does not press the game's control
kind: bug
status: draft
chapter: all
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/ui/PauseMenu.ts, src/game/ui/PauseMenu.test.ts, docs/ACCESSIBILITY.md]
---
## Goal
Holding Enter on Resume closes the Menu, hands the focus back to the game's control, and the key repeats then press that control. Seen in headless Chrome at 640x360 with the largest text, the game already loaded and the Menu opened with Escape: `ch02.game` clicked "Launch Harry" 3 times and `ch10.game` clicked the first galaxy card 3 times.

T-2041 fixed only the case where the game loads behind the Menu (`MiniGameScene.dropHeldEnter`). T-1442 covers repeats on the Menu's own buttons, which are gone once the Menu closes.

## Acceptance
- [ ] A test that fails without the change: Enter held on Resume presses nothing behind the Menu, and a new press after keyup still does.
- [ ] The same for Done in Settings opened from the Menu (not tried yet with a loaded game).
- [ ] Also covered: Enter held while closing the Fact book, and repeats that land on the Menu button itself.

## Notes / DO NOT
- Do not change what Enter does when no dialog was just closed.
