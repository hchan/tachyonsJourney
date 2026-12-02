---
id: T-0736
title: Explore passes the cosmic calendar's "Next year?" future card to the panel
kind: feature
status: ready
chapter: none
priority: normal
size: XS
model: sonnet
depends: [T-0647]
files: [src/game/ui/ExplorePanel.ts, src/game/ui/ExplorePanel.test.ts]
---
## Goal
T-0647 added `COSMIC_FUTURE` (src/story/cosmicCalendar.ts) and an optional `future` option on `CosmicCalendarPanel`. Nothing passes it yet, so the card is never shown. In the `calendar()` loader of `ExplorePanel.ts` (around line 50), pass `future: COSMIC_FUTURE[0]`. Import it inside the lazy loader so the entry chunk does not grow.
## Acceptance
- [ ] Test (fails first): opening the calendar from Explore passes a `future` whose id matches `COSMIC_FUTURE[0]`.
- [ ] `corepack pnpm gate` exits 0 and the entry chunk stays within budget.
## Notes / DO NOT
No string changes. No Prettier outside these files.
