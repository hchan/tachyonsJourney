---
id: T-0633
title: Panel a11y contract covers RecapQuizPanel and ChapterRecapCard
kind: task
status: ready
chapter: none
parent: T-0466
priority: normal
size: S
model: sonnet
depends: [T-0601, T-0604]
files: [src/game/ui/panels.a11y.contract.test.ts, src/game/ui/RecapQuizPanel.ts, src/game/ui/ChapterRecapCard.ts]
---
## Goal
Add both panels to the a11y contract that T-0605 built. Fix any failures in the panel files themselves.
## Acceptance
- [ ] The contract runs for both panels: dialog role, focus on open, Escape closes, focus goes back, nothing left in the DOM
- [ ] `corepack pnpm gate` exits 0
