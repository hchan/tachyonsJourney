---
id: T-1720
title: Docs say boot.ts, not main.ts, wires up the game
kind: docs
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1717]
files: [docs/ARCHITECTURE.md, docs/AUDIO.md, docs/UI-HELPERS.md, docs/UI-SCALE.md, src/game/architectureDoc.test.ts]
---
## Goal
`src/main.ts` now only calls `bootGame` (`src/game/boot.ts`). These lines still say `main.ts` creates the Director, shell, save warning, win moment or audio wiring: `docs/ARCHITECTURE.md` ~13, 60, 90; `docs/AUDIO.md` ~11, 18; `docs/UI-HELPERS.md` ~77, 80; `docs/UI-SCALE.md` ~18, 66. `ARCHITECTURE.md` ~60 also describes `?scene=fusion`, removed by T-1717.

## Acceptance
- [ ] Fails first: `architectureDoc.test.ts` gains a check that fails if these docs name `main.ts` as where that wiring happens, or still mention `?scene=`.
- [ ] Docs describe only what exists. `corepack pnpm docs:planned`, test, typecheck, lint, depcruise pass.

## Notes / DO NOT
- Only these files. Do not edit CLAUDE.md.
