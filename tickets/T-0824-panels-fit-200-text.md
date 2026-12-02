---
id: T-0824
title: Panels still scroll and fit at 200 % text
kind: task
status: ready
chapter: none
parent: none
priority: high
size: S
model: sonnet
depends: [T-0823]
files: [src/game/ui/EndingChoicePanel.test.ts, src/game/ui/RecapQuizPanel.test.ts, src/game/ui/TagQuizPanel.test.ts]
---
## Goal
These tests check each panel scrolls at `huge`. Repeat the check at `max` (200 %). If a panel overflows, stop and file a T-new ticket naming the panel file (this ticket edits tests only).
## Acceptance
- [ ] Each test has a `max` case. `corepack pnpm gate` exits 0.
