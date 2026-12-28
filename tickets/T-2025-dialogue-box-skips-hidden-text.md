---
id: T-2025
title: Continuing a story line can skip words below the fold of the dialogue box
kind: bug
status: ready
chapter: all
parent: T-1933
priority: normal
size: S
model: sonnet
depends: [T-2020]
files: [src/game/ui/DialogueBox.ts, src/game/ui/DialogueBox.test.ts]
---

## Goal

In a small window with the largest text, a long story line can be taller than the dialogue box. The box scrolls, but a
click, Enter or Space goes straight to the next line, so a player who does not scroll never sees the end of this one.
That advancing does not scroll first was found by reading `DialogueBox.ts`; it was not tried in a browser.

The overflow was seen while building T-2020, in headless Chrome at 640 x 360 with the largest text, where the box shows
three lines. Two trial wordings of `ch06.escape.1` (first a 27-word line, then a 25-word one) wrapped to four and hid
their last words. Neither was released. No line in the current story was checked, so none is known to overflow.

## Acceptance

- [ ] With a line taller than the box, a press shows the hidden words before it moves on (a test that fails without the
      change, and pictures at 640 x 360 with the largest text).
- [ ] A line that fits still advances with one press.
- [ ] Only hidden words cost a press: when just the box's bottom padding is out of view (three lines at 640 x 360 with
      the largest text), one press advances as before.
- [ ] Each such press shows the next part and keeps the last line already read in view; very long lines can take several.
      Under reduced motion the box jumps instead of gliding. If the player has scrolled to the end, one press advances.
- [ ] The first press still finishes a line that is being typed; the next line opens at its top; focus and the words sent
      to screen readers do not change. A line that advances by itself (the trailer) keeps its timing.
- [ ] The builder lists which current story lines are taller than the box at 640 x 360 and 480 x 270 with the largest text
      (measured in headless Chrome), so we know how often players meet this.

## Notes / DO NOT

- Do not change any story wording.
