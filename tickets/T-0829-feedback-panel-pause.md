---
id: T-0829
title: Feedback panel in the Pause menu
kind: feature
status: ready
chapter: none
parent: T-0045
priority: normal
size: M
model: sonnet
depends: [T-0828, T-0833]
files: [src/game/ui/FeedbackPanel.ts, src/game/ui/FeedbackPanel.test.ts, src/game/ui/PauseMenu.ts, src/game/ui/PauseMenu.test.ts, src/game/ui/panels.a11y.contract.test.ts, docs/ACCESSIBILITY.md, docs/PLAYTEST.md, docs/AUDIENCE.md]
---
## Goal
A Pause menu button opens a DOM dialog with three faces, a "This was confusing" button and the export code from T-0828. It meets the panel contract (dialog role, focus trap, Escape) and removes its listeners on close.
## Acceptance
- [ ] FeedbackPanel tests and a panels.a11y.contract.test.ts entry fail first.
- [ ] The "(planned)" lines in PLAYTEST.md and AUDIENCE.md are updated.
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
Button labels are draft copy for the owner. No network.
