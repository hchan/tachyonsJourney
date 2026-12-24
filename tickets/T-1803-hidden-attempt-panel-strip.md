---
id: T-1803
title: The hidden miss panel leaves no strip over the game
kind: bug
status: draft
chapter: none
parent: none
priority: high
size: S
model: sonnet
depends: []
files: [src/game/minigames/attemptPanel.ts, src/game/minigames/attemptPanel.test.ts]
---
## Goal
Found while building T-1799. The attempt panel sets `display:flex` inline, which beats the `hidden` attribute. After "Try again" an empty strip (the panel's padding and background, 32px tall) stays across the bottom of every mini-game and takes clicks and taps there.

- Seen in the force game: the strip covers the bottom of the direction buttons. At the largest text size with 200% zoom it covers most of the second row.
- A hidden panel must not be displayed. Keep the open panel's layout as it is.

## Acceptance
- [ ] A test that fails without the change: a hidden panel is not displayed, and it is displayed again when it reopens.
- [ ] In a headless browser, after a second miss and "Try again", `elementFromPoint` on the bottom edge of a game button returns that button.
