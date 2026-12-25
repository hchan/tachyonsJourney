---
id: T-1927
title: No focus call can scroll the page in a small window
kind: bug
status: ready
chapter: all
parent: none
priority: low
size: S
model: sonnet
depends: [T-1924]
files: [index.html, src/game/ui/indexCss.test.ts, src/game/minigames/kitchen/StarKitchenGame.ts, src/game/minigames/kitchen/StarKitchenGame.test.ts]
---

## Goal

Seen while building T-1924, in headless Chrome: in `ch02.kitchen` at 480x270 with Text size largest, `document.body.scrollTop` was 4 with each of the first three miss panels, so the whole game sat 4px too high and the panel ended at y 266. The other games with a miss that were probed at this size did not show it (`ch10.redshift` was not reached).

This is the same kind of fault as T-1924: `body` has `overflow: hidden`, so a focus on something past the bottom of the window scrolls the page, and it never scrolls back. A trace shows `body` moving by 4 just after a `focus()` call on an element at y 400 to 466, together with a scroll of the `data-kitchen-ui` box; it happens before the first miss. Which line of the game makes that call was not looked for.

Try the shared fix first: `overflow: clip` on `body` in `index.html` (keep `hidden` before it as the fallback). `clip` also blocks scrolling from code and from focus, so it would cover every game. Confirm in a browser that nothing scrolls instead, `html` included. Change the kitchen game only if that does not work.

## Acceptance

- [ ] At 480x270, Text size largest, `document.body.scrollTop` stays 0 through three miss panels in `ch02.kitchen`, and so does `document.documentElement.scrollTop`.
- [ ] Every control that focus used to scroll to can still be reached and seen: the title, Settings, a story scene, `ch02.kitchen` and `ch03.game`, tabbed through at 480x270 largest text.
- [ ] A test that fails without the change.
- [ ] Gate green.

## Notes / DO NOT

- DO NOT change any wording.
