---
id: T-0737
title: Document BonusGames and RecapQuiz panels in ACCESSIBILITY and drop UNDOCUMENTED
kind: docs
status: ready
chapter: none
priority: high
size: S
model: sonnet
depends: []
files: [docs/ACCESSIBILITY.md, src/game/ui/panels.a11y.contract.test.ts]
---
## Goal
`panels.a11y.contract.test.ts` (~line 255) has `UNDOCUMENTED = new Set(['RecapQuiz', 'BonusGames'])`. Add both panels to the "DOM panel contract" list in docs/ACCESSIBILITY.md (~line 36) and a BonusGames row in the Input table (Escape, Tab, focus return), then empty the set.
## Acceptance
- [ ] Emptying `UNDOCUMENTED` first fails the doc check; it passes once the doc names both.
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
Describe only what `BonusGamesPanel.ts` and `RecapQuizPanel.ts` do today. No panel code changes.
