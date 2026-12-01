---
id: T-0406
title: docs/MINIGAMES.md describes every mini-game as built
kind: docs
status: ready
chapter: none
size: S
model: sonnet
depends: []
files: [docs/MINIGAMES.md, docs/README.md]
---

## Goal

Write `docs/MINIGAMES.md`: one section per mini-game under `src/game/minigames/` (find them through the registry the scenes use and the chapter data `miniGame` ids). For each: chapter(s) using it, file path, what the player does, controls (pointer, keyboard incl. T-0399 zone keys, touch), how it reports win, fail and skip through the shared contract, retry/hint/skip, reduced-motion behaviour, text-scale (`uiFont`, `textScale.test.ts`), tests. Add a short "Adding a mini-game" section from `allGames.contract.test.ts` and `MiniGameScene`. Link it from `docs/README.md`.

Describe only what exists in code; mark anything planned `(planned)`. No host names. Do NOT run Prettier outside these files.

## Acceptance

- Every path and command in the doc exists (`ls`/`grep` them).
- `corepack pnpm gate` exits 0.
