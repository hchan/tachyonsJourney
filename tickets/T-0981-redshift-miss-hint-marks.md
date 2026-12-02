---
id: T-0981
title: Redshift marks the two cards named in a miss hint
kind: feature
chapter: ch10
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/redshift/RedshiftGame.ts, src/game/minigames/redshift/RedshiftGame.test.ts]
---
## Goal
After a wrong Check, the cards at `judgeOrder().firstWrong` and the one after it get a visible outline that doesn't rely on colour alone (thicker or dashed), plus " (look here)" in their accessible name. The marks clear on the next move or Try again.
## Acceptance
- [ ] Test (fails first): a wrong order marks exactly those two cards; the next move clears them.
- [ ] Marks are cleared on shutdown.
- [ ] `corepack pnpm gate` exits 0. Main session runs three-disposal-reviewer.
