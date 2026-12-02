---
id: T-0661
title: MINIGAMES.md covers the three bonus games; drop the stale "(planned)" lines
kind: docs
status: ready
chapter: none
parent: T-0448
priority: normal
size: S
model: sonnet
depends: [T-0660]
files: [docs/MINIGAMES.md, docs/GAME-DESIGN.md, docs/ARCHITECTURE.md]
---
## Goal
Add StarKitchen, StarBarcode and FossilLayers sections to docs/MINIGAMES.md. Say they are built and wired, that no chapter step reaches them yet (placement is planned, waiting on T-0456), and that `?minigame=ch02.kitchen` previews one. Add the three ids to the "Which scene" table. GAME-DESIGN.md:48 and ARCHITECTURE.md:70 still call MINIGAMES.md "(planned)", but it exists, so fix those two lines.
## Acceptance
- [ ] Every path, id and query named exists (check with `ls`/grep).
- [ ] `corepack pnpm docs:planned` passes.
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
Do NOT run Prettier outside these files.
