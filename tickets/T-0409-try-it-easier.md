---
id: T-0409
title: "Try it easier" button after a miss
kind: code
status: ready
chapter: none
size: S
model: sonnet
depends: []
files: [src/game/minigames/MiniGameScene.ts, src/game/minigames/MiniGameScene.test.ts, src/game/minigames/attemptPanel.ts, src/game/minigames/attemptPanel.test.ts]
---

## Goal

Six of eight mini-games already have `'gentle'` tuning, but `miniGameInit` (src/core/contracts.ts) always passes `'normal'`. After the first miss, the shared retry panel offers a "Try it easier" button: the child chooses; nothing switches on automatically. It retries this mini-game with `difficulty: 'gentle'` for the rest of that attempt run. Hint, Retry and Skip stay. No save change, no Director change, no edit to contracts.ts (read the difficulty override inside MiniGameScene). The button is a DOM button, keyboard and screen-reader reachable, text via `uiFont()`. Read node_modules/phaser/skills/scenes/SKILL.md first.

Do NOT run Prettier outside these files.

## Acceptance

- Tests: the button appears from the first miss; clicking it restarts with `difficulty === 'gentle'`; the button is gone on shutdown; `allGames.contract.test.ts` still passes.
- Report the new player-facing strings. `corepack pnpm gate` exits 0.
