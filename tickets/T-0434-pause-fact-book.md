---
id: T-0434
title: Fact book from the Pause menu
kind: feature
status: ready
chapter: none
size: S
model: sonnet
depends: []
files: [src/game/ui/PauseMenu.ts, src/game/ui/PauseMenu.test.ts, src/game/shell.ts]
---

## Goal

Add an `onOpenFactBook` option and a "Fact book" button to the Pause menu. `shell.ts` opens `openFactBookPanel` with `factBook(CHAPTERS, director.state)` the same way `onOpenSettings` works (menu inert while open, focus and resume afterwards). Tests: the button calls the callback; focus comes back after Escape.

Do NOT run Prettier outside these files. No dependency changes. Run `corepack pnpm gate`.

## Acceptance

- New tests fail first, then pass. Gate exits 0.
