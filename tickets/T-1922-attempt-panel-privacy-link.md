---
id: T-1922
title: The Privacy link does not sit on the miss panel's buttons in a 480x270 window
kind: bug
status: draft
chapter: all
parent: none
priority: low
size: S
model: sonnet
depends: [T-1896]
files: [src/game/minigames/attemptPanel.ts, src/game/minigames/attemptPanel.test.ts]
---
## Goal
Seen in headless screenshots and measurements while building T-1896. At 480x270 with Text size
largest, the fixed Privacy link is drawn over the lower right part of "Try it easier" on the miss
panel (ch04 colour pick, after the third wrong pick). The panel is shared by every mini-game, and
it is a `role="group"`, so T-1920 (dialogs only) does not reach it.

## Acceptance
- [ ] At 480x270, Text size largest, the link covers no button on the miss panel. Before and after screenshots.
- [ ] The link is still there and can be clicked.
- [ ] At 1280x720 nothing changes.
- [ ] A test that fails without the change. Gate green.

## Notes / DO NOT
- DO NOT change any wording.
- Only the colour pick game was looked at. Check other mini-games' panels before choosing the fix.
