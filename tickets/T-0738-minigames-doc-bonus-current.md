---
id: T-0738
title: MINIGAMES.md bonus section describes the built Explore panel and Director.playBonus
kind: docs
status: ready
chapter: none
priority: high
size: S
model: sonnet
depends: []
files: [docs/MINIGAMES.md, src/game/minigames/minigamesDoc.test.ts]
---
## Goal
docs/MINIGAMES.md (~line 85) still marks the Explore bonus panel and `Director.playBonus` as `(planned)`; both landed (T-0673, T-0674, T-0675, T-0732). Rewrite the paragraph: Title -> Explore -> `BonusGamesPanel` -> `playBonus` -> back to Explore. Keep "(planned)" only for in-chapter placement.
## Acceptance
- [ ] New test (fails first): the bonus section names `openBonusGamesPanel` and `playBonus`, and no line mentioning `playBonus` contains `(planned)`.
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
Read `Director.ts` but never edit it (shared file). Do not touch ExplorePanel (T-0736).
