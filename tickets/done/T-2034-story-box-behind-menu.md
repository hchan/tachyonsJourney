---
id: T-2034
title: Story box stays put behind the Menu, and the arrow gives it the focus
kind: bug
status: dropped
chapter: all
parent: T-1933
priority: low
size: S
model: sonnet
depends: [T-2032]
files: [src/game/ui/DialogueBox.ts, src/game/ui/DialogueBox.test.ts]
---

## Goal

Two small points from the accessibility review of T-2032. Both were found by reading the code, so reproduce each in headless Chrome first; if one does not happen, say so and leave it alone.

1. With the Menu open, a click on a part of the story box or its arrow that the Menu does not cover moves the story on behind it. Keys already check for an open dialog; clicks do not.
2. Open the Menu with the mouse and press Escape: the focus returns to the Menu button. A click on the arrow then leaves the focus there, so the next Space opens the Menu again. A click on the box gives the box the focus; the arrow should do the same.

## Acceptance

- [ ] While a dialog is open, clicks on the box and the arrow do nothing, and the focus stays in the dialog.
- [ ] With no dialog open, a click on the arrow leaves the focus on the box, and Space then moves the story on once.
- [ ] Tests for both that fail first; the double click tests from T-2032 still pass unchanged.

## Notes / DO NOT

- The arrow stays hidden from screen readers and out of the Tab order.
- No change to the words, the layout or the look.

## Dropped

Folded into T-2035, which changes the same two files.
