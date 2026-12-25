---
id: T-1924
title: The platformer's miss panel covers the Menu button in a 480x270 window
kind: bug
status: draft
chapter: ch03
parent: none
priority: low
size: S
model: sonnet
depends: [T-1922]
---
## Goal
Seen in headless screenshots while building T-1922, the same before and after that change. In
ch03.game at 480x270 with Text size largest, after Try again was clicked with the mouse and the
next miss, the miss panel sat above the on-screen arrow buttons. Its top was at y 19, over most of
the Menu button and the mission line. The first miss panel, before the click, reached the bottom of
the window.

## Acceptance
- [ ] At 480x270, Text size largest, the Menu button is not covered by the miss panel. Before and after screenshots.
- [ ] A test that fails without the change.

## Notes / DO NOT
- DO NOT change any wording.
- ch08.game (the other platformer) did not show this in the same run. Why was not looked into.
