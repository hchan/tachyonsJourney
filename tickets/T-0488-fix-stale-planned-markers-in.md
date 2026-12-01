---
id: T-0488
title: Fix stale (planned) markers in glossary and game design
kind: docs
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [docs/GLOSSARY.md, docs/GAME-DESIGN.md]
---
## Goal
In the glossary, Director, `MiniGameScene`, ThreeHost, ThreeStage and Gate exist but are marked `(planned)`. Add the missing terms: Try it easier / gentle, Fact book, Word book, Discoveries, Cosmic calendar. Point each one at its source file. In GAME-DESIGN, update D2 to describe the shared "Try it easier" button in `attemptPanel.ts` and `MiniGameScene.tryEasier`.
## Acceptance
- [ ] Every remaining `(planned)` line names something that does not exist.
- [ ] `docs-links.test.ts` passes, and `corepack pnpm gate` exits 0.
