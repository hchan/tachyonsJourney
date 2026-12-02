---
id: T-0672
title: Pure bonus-game list with unlock state from completed chapters
kind: feature
status: ready
chapter: none
parent: T-0448
priority: high
size: S
model: sonnet
depends: []
files: [src/core/bonusGames.ts, src/core/bonusGames.test.ts]
---
## Goal
`bonusGames(registry: readonly Chapter[], completed: readonly ChapterId[])` returns `{ miniGameId, chapterId, chapterNumber, chapterTitle, mission, unlocked }[]` in registry order. A bonus game is a spec in a chapter's `extraMiniGames` that no `minigame` step in that chapter names. Skip placeholder chapters. `chapterNumber` is the chapter's place in the list plus 1. `unlocked` is true when `completed.includes(chapterId)`. Pure: no phaser, three or DOM.
## Acceptance
- [ ] Tests written first, using a fixture registry: a game named by a step is left out, a chapter not yet finished gives `unlocked: false`, unknown completed ids are ignored, placeholder chapters are left out.
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
Only the lazy UI imports this module. Do not import it from `Director.ts` or `TitleScene.ts`, because of the entry chunk budget.
