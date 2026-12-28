---
id: T-2110
title: Force game text cannot be scrolled with the keyboard in small windows
kind: bug
status: ready
chapter: ch09
parent: none
priority: normal
size: S
model: sonnet
depends: [T-2107]
files: [src/game/minigames/force/ForceGame.ts, src/game/minigames/force/ForceGame.test.ts]
---

## Goal

In small windows with largest text (480x270, for example) the force game's text box shows about one line and the rest
has to be scrolled to. The box has `pointer-events:none` and cannot take focus, and the arrow keys move between the six
direction buttons, so a keyboard player has no key that scrolls it. From the accessibility review of T-2107; the
problem was there before that ticket.

## Acceptance

- [ ] A failing-first test: when the text does not fit, Page Down and Page Up scroll the box from any direction button,
      about a line short of a full box so no line is skipped.
- [ ] Every line of the how-to, question and hint can be reached that way at 480x270 with largest text, and the focus
      stays on the button.
- [ ] A mouse player can reach the same lines in that window (check whether the wheel works today; if not, fix it
      without the box taking clicks meant for the picture).
- [ ] Arrow keys still move between the buttons, keys 1 to 6 still push, and nothing changes where the text fits.
- [ ] Any listener added is gone after shutdown, across two restarts.

## Notes / DO NOT

- `scrollWords` in `FusionGame.ts` (T-2108) is a similar fix, but it uses the arrow keys, which are taken here.
- Do not change the wording, the button sizes or the panel's place.
