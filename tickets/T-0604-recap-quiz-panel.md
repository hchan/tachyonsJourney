---
id: T-0604
title: Recap quiz DOM panel (not yet opened from anywhere)
kind: feature
status: ready
chapter: all
parent: T-0466
priority: normal
size: S
model: sonnet
depends: [T-0603]
files: [src/game/ui/RecapQuizPanel.ts, src/game/ui/RecapQuizPanel.test.ts]
---
## Goal
Add `openRecapQuizPanel(doc, host, opts)`, built like `TagQuizPanel`.
- It is a dialog with `aria-modal`, real buttons, a `role="status"` feedback line, and Escape to close. Tab stays inside, and focus goes back to the opener.
- `close()` can be called twice.
- No motion. Nobody can lose: wrong answers are explained, never counted against the player.
- Opening it from the Title screen or the Explore hub is a `T-new-*` follow-up, because those files are owned elsewhere.
## Acceptance
- [ ] The panel's own test checks the same rules as `panels.a11y.contract.test.ts`, plus answering, the feedback line and closing.
- [ ] `corepack pnpm gate` exits 0
- [ ] Do NOT run Prettier outside these files
