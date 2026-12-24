---
id: T-1803
title: The hidden miss panel leaves no strip over the game
kind: bug
status: ready
chapter: none
parent: none
priority: high
size: S
model: sonnet
depends: [T-1799]
files: [index.html, src/game/ui/indexCss.test.ts]
---
## Goal
Found while building T-1793 and T-1799. The attempt panel sets `display:flex` inline, which beats the browser's own rule for the `hidden` attribute. After "Try again" an empty strip (the panel's padding and background, 32px tall) stays across the bottom of every mini-game and takes clicks and taps there. At the largest text size with 200% zoom it covers most of the force game's second button row.

- Add one page-wide rule to the style block in `index.html`: `[hidden] { display: none !important; }`. It fixes every element that is hidden with an inline display, not only this panel. Then drop the `#rotate-hint[hidden]` rule, which it replaces.
- Check first that nothing sets `hidden` and still relies on being shown (`git grep -nE '\.hidden = |\[hidden\]' -- src index.html`). If something does, stop and report it.
- Keep the open panel's layout as it is.

## Acceptance
- [ ] A test in `indexCss.test.ts` that fails without the rule.
- [ ] In a headless browser, after a second miss and "Try again", `elementFromPoint` on the bottom edge of a game button returns that button, and the panel shows again on the next miss. Check the ratio and force games.
- [ ] The rotate hint still shows in narrow portrait and still closes.
- [ ] Gate green.
