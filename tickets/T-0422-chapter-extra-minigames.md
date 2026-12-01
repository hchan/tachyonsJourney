---
id: T-0422
title: A chapter can hold more than one mini-game; spin-pair family and tip field
kind: feature
status: ready
chapter: none
size: S
model: sonnet
depends: []
files: [src/story/types.ts, src/core/contracts.ts, src/core/contracts.test.ts, src/game/Director.ts, src/game/Director.test.ts, src/story/chapters/index.test.ts]
---

## Goal

Owner decision (2026-12-01): chapter 1 keeps its dodge game AND gets a new spin-pair game before the Big Bang. Today `miniGameInit` (src/core/contracts.ts:45) always uses `chapter.miniGame`.

1. `src/story/types.ts`: add `'spin-pair'` to `MiniGameFamily`; add optional `extraMiniGames?: readonly MiniGameSpec[]` to `Chapter`; add optional `tip?: FactCard` to `MiniGameSpec` (a card a game may show mid-play).
2. `contracts.ts`: `miniGameInit(chapter, settings, seed, miniGameId?)` picks the spec whose id matches from `miniGame` and `extraMiniGames`; unknown id throws. Export `miniGameSpecs(chapter)` returning all specs.
3. `Director.ts`: pass `step.miniGameId`. Nothing else changes in the Director.
4. `index.test.ts`: every `minigame` step id resolves to a spec of its chapter, and spec ids are unique across the game.

If a test elsewhere requires every family to have a scene, add `'spin-pair'` to its known-pending list rather than adding a scene (T-0423 builds it). This is the only ticket touching these shared files. Do NOT run Prettier outside these files. No dependency changes. Run `corepack pnpm gate`.

## Acceptance

- New tests fail first, then pass; existing chapters behave exactly as before. Gate exits 0.
