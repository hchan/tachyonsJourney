---
id: T-0341
title: "A11y: dialogue live region outside the button; setReducedMotion"
kind: feature
status: done
chapter: none
parent: T-0044
size: S
model: sonnet
depends: []
files: [src/game/ui/DialogueBox.ts, src/game/ui/DialogueBox.test.ts, tickets/done/T-0341-a11y-dialogue-live-region.md]
---
## Goal
Part B of the T-0044 accessibility pass.
- The polite aria-live region (`dialogue-box__live`, DialogueBox.ts:81-96) sits inside an element with `role="button"`. Screen readers flatten a button's children, so the live updates may not be announced. Make the live region a sibling of the button element, appended to the same parent (still visually hidden), and remove it in `destroy()`. `element` stays the role=button box.
- The long `aria-label` hides the line text from the button's name. Put the instruction ("Press Enter or Space, or tap, to continue.") in a visually hidden element and point to it with `aria-describedby`. Give the button a short label like "Dialogue". Remove the hidden element in `destroy()`.
- Add a public `setReducedMotion(on: boolean)`. When turned on during a typewriter line, it finishes the line at once. Later lines follow the new value. `opts.reducedMotion` is readonly, so keep the value in a private field.

## Acceptance
- [ ] Tests (fail before the change): the live region is not a descendant of `element`, and it gets the full line text; `aria-describedby` resolves to the instruction text; `setReducedMotion(true)` mid-line shows the whole line and stops the timer; `destroy()` leaves no nodes behind in the parent.
- [ ] `corepack pnpm gate` passes.
