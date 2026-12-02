---
id: T-0775
title: GAME-DESIGN.md bonus-games section describes the Explore menu that now exists
kind: docs
status: ready
chapter: none
parent: none
priority: normal
size: S
model: haiku
depends: []
files: [docs/GAME-DESIGN.md]
---
## Goal
GAME-DESIGN.md line 65 says "`(planned)`: no Explore menu exists yet". `ExplorePanel.ts` and `BonusGamesPanel.ts` (T-0674) exist, and bonus games unlock when their chapter is finished. Describe what exists and link to the code.
## Acceptance
- [ ] `grep -n "no Explore menu exists yet" docs/GAME-DESIGN.md` prints nothing. `corepack pnpm gate` exits 0.
## Notes / DO NOT
- Do not copy or change any wording players see.
