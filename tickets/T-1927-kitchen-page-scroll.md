---
id: T-1927
title: The kitchen game never scrolls the page in a small window
kind: bug
status: draft
chapter: ch02
parent: none
priority: low
size: S
model: sonnet
depends: []
---

## Goal

Seen while building T-1924, in headless Chrome: in `ch02.kitchen` at 480x270 with Text size largest, `document.body.scrollTop` was 4 with each of the first three miss panels, so the whole game sat 4px too high and the panel ended at y 266. The other games with a miss that were probed at this size did not show it (`ch10.redshift` was not reached).

This is the same kind of fault as T-1924: `body` has `overflow: hidden`, so a focus on something past the bottom of the window scrolls the page, and it never scrolls back. A trace shows `body` moving by 4 just after a `focus()` call on an element at y 400 to 466, together with a scroll of the `data-kitchen-ui` box; it happens before the first miss. Which line of the game makes that call was not looked for.

## Acceptance

- [ ] The report names the focus or scroll call that moves the page.
- [ ] At 480x270, Text size largest, `document.body.scrollTop` stays 0 through three miss panels in `ch02.kitchen`.
- [ ] A test that fails without the change.

## Notes / DO NOT

- DO NOT change any wording.
