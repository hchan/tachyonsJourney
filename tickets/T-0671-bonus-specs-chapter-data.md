---
id: T-0671
title: Bonus game specs in chapter data (ch02.kitchen, ch04.barcode, ch08.fossils)
kind: content
status: ready
chapter: all
parent: T-0448
priority: high
size: S
model: sonnet
depends: [T-0663]
files: [src/story/chapters/ch02-lost-and-alone.ts, src/story/chapters/ch04-escape-into-the-vacuum.ts, src/story/chapters/ch08-dinosaurs-to-mammals.ts, src/story/chapters/bonus-games.test.ts]
---
## Goal
Add one `extraMiniGames` entry to each of the three chapters. Use the ids already in `src/game/scenes/minigameMap.ts`: `ch02.kitchen` (`merge-chain`), `ch04.barcode` (`line-match`) and `ch08.fossils` (`layer-sort`). Each entry needs `mission`, `howToPlay`, a kind `hint` and a tagged `tip`. Copy the format of the `ch01.spin` entry in `ch01-she-said-yes.ts`. Do not add a step that names these ids.
## Acceptance
- [ ] Write `bonus-games.test.ts` first and see it fail: `miniGameInit(chapter, DEFAULT_SETTINGS, 1, id)` returns the spec for each id, every id has an entry in `MINIGAME_SCENES`, and no step in any chapter names these ids.
- [ ] `science-fact-checker` passes. Tips agree with the values pinned by T-0663.
- [ ] `corepack pnpm gate` exits 0, including the size check on the `story` chunk.
## Notes / DO NOT
Text for ages 9-13: short sentences, no numbers that T-0663 has not pinned. Do not touch `index.ts` or `types.ts`. Do NOT run Prettier outside these files.
