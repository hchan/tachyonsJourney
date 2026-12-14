---
id: T-0345
title: "A11y: fact card tier hint is visible text; Next button describes the card"
kind: feature
status: done
chapter: none
parent: T-0044
size: S
model: sonnet
depends: []
files: [src/game/ui/FactCardView.ts, src/game/ui/FactCardView.test.ts, src/game/scenes/ResultScene.ts, src/game/scenes/ResultScene.test.ts, tickets/done/T-0345-a11y-fact-card-hint.md]
---
## Goal
Part E of the T-0044 accessibility pass.
- The tier hint (`tagHint`, FactCardView.ts:42) is only a `title` tooltip: touch, keyboard and most screen-reader users never get it. Show it as a small visible line under the tier label (class `fact-card__hint`, about 0.85x the body size, `uiFont`-based, readable contrast). Remove the `title` attribute. Default: always shown. (Owner decision open: always, or behind a setting. Keep it to one element, so a later toggle is a one-line change.)
- In ResultScene, give the Next/Continue button `aria-describedby` pointing at the current card's element (give the card a stable unique id), so screen-reader users hear which fact the button moves on from. Update it when the card changes.
- Teardown is unchanged: everything is still removed on shutdown.

## Acceptance
- [ ] Tests (fail before the change): the hint text is in the card's visible DOM with no `title` attribute; the button's `aria-describedby` resolves to the current card and follows Next.
- [ ] `corepack pnpm gate` passes.
