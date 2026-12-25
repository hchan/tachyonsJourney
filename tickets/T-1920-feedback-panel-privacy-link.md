---
id: T-1920
title: The Privacy link does not sit on open dialogs in a small window
kind: bug
status: ready
chapter: all
parent: none
priority: low
size: S
model: sonnet
depends: [T-1918]
files: [index.html, src/game/ui/indexCss.test.ts, docs/UI-SCALE.md]
---

## Goal

Seen in T-1918's screenshots. At 640x360 with Text size largest, the fixed Privacy link is drawn over the bottom right corner of the "Tell us how it went" panel, on its border and next to its last visible line.

Rescoped after a first try that moved only the feedback panel: a strip of the Pause menu showed below it. The cause is shared. Dialogs live inside `#game` (z-index 1) and the link is at z-index 2, so it is drawn over every one of them. Fix it once in `index.html`: in small windows, `#privacy-link` gets `visibility: hidden` while a visible `[role="dialog"]` or `[role="alertdialog"]` is open, and comes back when it closes.

## Acceptance

- [ ] At 640x360 at every text size, the link is not drawn over the Pause menu, Feedback, Settings, the Exit confirm or a title screen panel. Checked by before/after screenshots.
- [ ] It is back, visible and clickable, once the dialog closes, on the title screen and in a game.
- [ ] No panel moves. `FeedbackPanel.ts` is as it was on master.
- [ ] At 1280x720 nothing changes.
- [ ] Elements with a dialog role that are not modal, or are in the DOM but not shown, do not hide the link.
- [ ] A test that fails without the change. Gate green.

## Notes / DO NOT

- Use the same small-window media query as the Hint and Keep going rule. `visibility` keeps the link's box, which many games measure.
- DO NOT change any wording or hide the link for good.
