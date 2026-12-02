---
id: T-0526
title: Attempt panel nudges toward "Try it easier" after repeat misses
kind: feature
status: ready
chapter: all
size: S
model: sonnet
priority: high
parent: T-0466
depends: []
files: [src/game/minigames/attemptPanel.ts, src/game/minigames/attemptPanel.test.ts]
---
## Goal
From the second miss on, show one extra line of DOM text (for example "Want a gentler go? Try it easier.") and move focus to the easier button. Show neither once the game is gentle.
## Acceptance
- [ ] A test fails without the change: the line is hidden after one miss, shown after two, and hidden when gentle. Its text has none of the banned words.
## Notes
Do not edit `a11y.contract.test.ts` (another ticket is changing it). If moving focus breaks that test, stop and report.
