---
id: T-1892
title: Place the win line again when the window is resized or zoomed
kind: bug
status: ready
chapter: all
parent: none
priority: low
size: S
model: sonnet
depends: [T-1875, T-1889]
files: [src/game/ui/WinMoment.ts, src/game/ui/WinMoment.test.ts]
---
## Goal
The win line picks its spot once, just before it appears. If the window is resized or zoomed while it is up (about 2 seconds), it keeps that spot and may cover text that has moved under it.

## Seen
From reading `src/game/ui/WinMoment.ts`. Not reproduced in a browser.

## Acceptance
- [ ] After a resize while the line is up, it covers no text.
- [ ] No resize listener is left after the line hides or `destroy()` is called.
- [ ] A test that fails without the change.
- [ ] Gate green.

## Notes / DO NOT
- DO NOT change any wording.
