---
id: T-0764
title: BonusGamesPanel tests cover Close, Shift+Tab and close after Play
kind: task
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/ui/BonusGamesPanel.test.ts, src/game/ui/BonusGamesPanel.ts]
---
## Goal
Not covered yet: the Close button, Shift+Tab wrapping, Tab from outside the panel, `close()` after Play.
## Acceptance
- [ ] Close calls `onClose` once, returns focus and removes the keydown listener.
- [ ] `close()` after Play does not call `onClose`.
- [ ] Shift+Tab on the content element wraps to the last button.
- [ ] Mutation check: removing `if (!teardown()) return;` from `close` makes a test fail (say so in the commit).
- [ ] `corepack pnpm gate` exits 0.
