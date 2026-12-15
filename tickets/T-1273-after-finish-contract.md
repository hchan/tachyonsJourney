---
id: T-1273
title: Mini-games do nothing after finishing (contract test)
kind: code
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/game/minigames/afterFinish.contract.test.ts]
---
## Goal
For every entry in MINIGAME_SCENES using sceneHarness: skip after two misses, then call missed(), retry() and tryEasier() again. Assert no panel shows, no extra cue fires, results.length === 1 and miniInit.difficulty is unchanged. Failing first: a deliberately broken stub whose tryEasier ignores isFinished must be flagged. Model on allGames.contract.test.ts and the SOUND_CUE_EVENT test in MiniGameScene.test.ts. Test only; do not edit game code.
