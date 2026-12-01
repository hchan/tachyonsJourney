---
id: T-new
title: In-game Menu button that pauses and offers Exit to Title
kind: feature
status: draft
chapter: all
parent: T-0070
size: S
model: sonnet
depends: [T-0072, T-0079]
files: [src/game/ui/MenuButton.ts, src/game/ui/MenuButton.test.ts]
---
## Goal
Found by T-0079: `Director.pause()`, `resume()` and `exitToTitle()` exist, but nothing in `src/` calls them, so "Menu always available" is not true. Add a DOM Menu button (keyboard reachable) shown on every step scene: Resume, Settings, Exit to Title. Exit keeps the place. Then flip the `(planned)` row in `docs/NO-GAME-OVER.md` and add a test to `src/game/noGameOver.test.ts`.
