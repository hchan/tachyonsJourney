---
id: T-2029
title: Fossil game keeps the wrong-stack hint in view in tiny windows
kind: bug
status: ready
chapter: ch08
parent: T-1933
priority: high
size: S
model: sonnet
depends: [T-2014]
files: [src/game/minigames/fossils/FossilLayersGame.ts, src/game/minigames/fossils/FossilLayersGame.test.ts]
---

## Goal

Measured on master (aa74028d) in headless Chrome at 480x270 with the largest text, where the words, cards and layers
share one scroll about 100 px high: after a first wrong stack, none of the hint's six lines is in view. The player sees
only the end of its last word, so nothing says the stack was wrong. `judge()` shows the hint with `say()`, which scrolls
to the top, and then `focusFirstCard()` focuses a layer lower down, which scrolls the hint away.

## Decision

After a miss, when the hint would not stay in view next to the focused button, put the focus on the hint itself
(focusable by script only) and start at its first line. The arrow keys then scroll it, and Tab, or Enter or Space, goes on
to the button that has the focus today. Focus must never sit on a button the player cannot see. Where the hint and the
button both fit, nothing changes.

Short lines after a pick or a placement ("Pick its layer") may stay out of view: the next button to use is in view.

## Acceptance

- [ ] At 480x270 with the largest text, the first line of the hint is in view after a first miss, with mouse and with keys,
      and all of it can be read by scrolling; the player can then lift a fossil with keys only.
- [ ] The same check for the second miss ("Try again" panel), or say that the panel already covers it.
- [ ] A test that fails without the change.
- [ ] 1280x720 and 640x360, normal and largest text: same focus and same pictures as before.

## Notes / DO NOT

- The live region must still announce the hint once, not twice.
- Do not change rules, wording, hit areas or the focus order elsewhere. One `aria-live="polite"` region only.
- `~/.scratch/fossil-miss/miss.ts` measures the lines in view; copy it, do not edit it.
