---
id: T-1835
title: Choosing a card in the redshift game does not scroll the player back
kind: bug
status: ready
chapter: ch10
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1808]
files: [src/game/minigames/redshift/RedshiftGame.ts, src/game/minigames/redshift/RedshiftGame.test.ts]
---
## Goal
T-1808 made the redshift game one scrolling column at large text. `reveal()` runs on every `fit()`, so choosing or moving a card also scrolls the column, away from the card the player is using. Scroll to the message only when there is a new message to read (call `reveal()` from `say()`), and keep the player's scroll position across every other `fit()`.

Also: the restart test in `RedshiftGame.test.ts` says it covers two restarts but its loop does one. Make it do two.

## Acceptance
- [ ] A test that fails without the change: in the stacked layout, with the column scrolled down, a refit with no new message leaves `scrollTop` as it was.
- [ ] A test that a new message is still scrolled into view.
- [ ] The restart test really restarts the scene twice.
- [ ] Headless screenshots at largest text, 1280x720 and 1024x768: scroll to the last card, choose it and move it; it stays on screen.
- [ ] Gate green.

## Notes / DO NOT
- The focused card must stay visible when the player moves between cards with the keyboard.
- The layout at normal text size does not change.
