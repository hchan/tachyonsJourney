---
id: T-0340
title: "A11y: visible focus ring everywhere, high-contrast sound captions"
kind: feature
status: done
chapter: none
parent: T-0044
size: S
model: sonnet
depends: []
files: [index.html, src/game/ui/indexCss.test.ts, tickets/done/T-0340-a11y-focus-ring.md]
---
## Goal
Part A of the T-0044 accessibility pass. Keyboard users need to see where focus is in every mode, not only in high contrast (index.html:87 has a focus style only for `data-high-contrast`).
- Add a global `:focus-visible` rule: a 3px solid `#ffe14d` outline with a 2px offset, for `button`, `[tabindex]`, `[role="button"]`, `a`, `input` and `.dialogue-box`. Keep the existing high-contrast and `#privacy-link` rules working (do not weaken them).
- Do not remove outlines anywhere (`outline: none` without a replacement is a bug).
- Add `.sound-caption` to the high-contrast block (index.html:76-80), so captions get the same high-contrast background and border.

## Acceptance
- [ ] `indexCss.test.ts` checks that the global `:focus-visible` rule exists with a visible outline, and that `.sound-caption` is in the high-contrast selectors (fails before the change).
- [ ] No `outline: none` / `outline: 0` without a `:focus-visible` replacement.
- [ ] `corepack pnpm gate` passes.
