---
id: T-new
title: The closed miss panel leaves a strip over the game buttons
kind: bug
status: draft
chapter: all
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/attemptPanel.ts, src/game/minigames/attemptPanel.test.ts]
---
## Goal
After "Try again" in the chapter 9 mixer, a see-through dark strip about 32px high (at 1280x720) stays at the bottom of the screen. It lies over the lower edge of the game buttons. Seen in headless screenshots while building T-1793, at normal and largest text, before and after that change.

Likely cause, from reading the code: `buildAttemptPanel` sets `display:flex` inline, which beats the `hidden` attribute that `update()` sets. The empty panel keeps its padding, background and `pointer-events:auto`.

## Acceptance
- [ ] A test that fails without the change: a panel with `root.hidden = true` is not displayed.
- [ ] After "Try again" no strip is left and the full height of each button takes taps.
- [ ] `corepack pnpm check:post-merge` is green.
