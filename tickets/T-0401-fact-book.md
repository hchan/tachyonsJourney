---
id: T-0401
title: Fact book: the fact cards from finished chapters
kind: feature
status: ready
chapter: none
size: M
model: sonnet
depends: []
files:
  - src/core/factBook.ts
  - src/core/factBook.test.ts
  - src/game/ui/FactBookPanel.ts
  - src/game/ui/FactBookPanel.test.ts
  - src/game/scenes/TitleScene.ts
  - src/game/scenes/TitleScene.test.ts
---

## Goal

Bonus content (main-session decision 2026-12-01): a "Fact book" button on the Title opens a DOM dialog listing the fact cards of finished chapters only, grouped by chapter, each with its `established` / `best-idea` / `what-if` tag shown in words a child understands. `src/core/factBook.ts` is pure (save data + chapter registry → list); no phaser, three or DOM imports there. The panel is a real dialog: focus trap, Escape and a Close button, screen-reader labels, `uiFont()` sizes, scroll at Huge text, removed on close and on scene shutdown. Do not disturb the Title backdrop teardown or its memory tests. With no finished chapters it shows a kind line, e.g. "Finish a chapter to fill your Fact book!". Do not touch ch10, `src/story/types.ts` or `chapters/index.ts`.

## Acceptance

- Core tests fail first: an empty save gives nothing; finishing ch01 gives ch01's cards with their tags.
- Panel tests: focus trap, Escape closes, DOM gone after Title shutdown.
- `corepack pnpm gate` exits 0. The main session runs code-reviewer and dialogue-tone-editor on the new strings.
