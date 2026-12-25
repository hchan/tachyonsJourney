---
id: T-1918
title: The focus ring is faded on the zone game's rested buttons and on the pressed "confusing" button
kind: bug
status: ready
chapter: all
parent: none
priority: low
size: M
model: sonnet
depends: [T-1917]
files: [src/game/minigames/zone/ZoneBandGame.ts, src/game/minigames/zone/ZoneBandGame.test.ts, src/game/ui/FeedbackPanel.ts, src/game/ui/FeedbackPanel.test.ts]
---
## Goal
`ZoneBandGame.restButtons()` (after a win) and the "confusing" button in `FeedbackPanel` set
`aria-disabled` and `opacity: 0.6` on the button itself. Both stay focusable, so their keyboard focus
ring is faded too, the same fault T-1917 fixed on the fossil cards. Found by reading the code while
building T-1917; not yet checked in a browser.

## Acceptance
- [ ] With the keyboard, the focus ring on these buttons is at full strength.
- [ ] The buttons still look resting, with and without high contrast.
- [ ] A test that fails without the change. Gate green.

## Notes / DO NOT
- Do not change wording, size or position. High contrast forces button colours with `!important` (index.html), so fade the contents rather than rely on colour alone.
