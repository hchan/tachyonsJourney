---
id: T-0746
title: REPO-MAP.md lists bonus, string-memory and ending-backdrop modules
kind: docs
status: ready
chapter: none
priority: low
size: S
model: sonnet
depends: []
files: [docs/REPO-MAP.md, src/game/repoMapDoc.test.ts]
---
## Goal
Add one row each for `core/bonusGames.ts`, `ui/BonusGamesPanel.ts`, `story/stringMemories.ts`, `minigames/string/beads.ts`, `core/audio/harmonics.ts`, `three/stages/endingBackdrops.ts`.
## Acceptance
- [ ] Test (fails first): each path appears in the doc.
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
Describe only what exists.
