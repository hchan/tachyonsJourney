---
id: T-1930
title: All six force buttons fit in the window at 480x270 with the largest text
kind: bug
status: draft
chapter: all
parent: none
priority: low
size: S
model: sonnet
depends: []
files: [src/game/minigames/force/ForceGame.ts, src/game/minigames/force/ForceGame.test.ts]
---

## Goal

Seen while building T-1927, in headless Chrome, the same before and after that change: in ch09.force at 480x270 with Text size largest, the sixth button, "Out of the screen", reaches 19px below the window. Tab brings it into view by scrolling the page, which stays scrolled because the page hides its overflow. A mouse player sees only the top of the button.

This is the one screen T-1927's walk found whose page can still be scrolled. The walk did not include ch10.redshift, the ending screens or the panels opened from the title.

## Acceptance

- [ ] At 480x270, Text size largest, all six buttons show in full without the page scrolling.
- [ ] `document.body.scrollTop` stays 0 while Tab goes round the game and its miss panel.
- [ ] A test that fails without the change.
- [ ] Gate green.

## Notes / DO NOT

- DO NOT change any wording.
- Clipping the body's overflow instead was tried in T-1927 and cut this button off.
