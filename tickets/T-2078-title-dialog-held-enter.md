---
id: T-2078
title: A held Enter on Done in the Title's Settings opens Settings again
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

Found while testing T-2074. On the Title screen, open Settings and hold Enter on Done: the dialog closes, the focus goes
back to the Title's Settings button and the key's repeats open Settings again. Seen in headless Chrome at 1280x720 and at
640x360 with the largest text. T-2074 only covers the in-game Menu (`PauseMenu.ts`). The Title's other dialogs have not
been tried.

## Acceptance

- [ ] A failing-first test: Enter held on a Title dialog's close button does not reopen the dialog, and a new press
  after keyup does open it.
- [ ] The Title's other dialogs are tried too, and fixed if they do the same.
