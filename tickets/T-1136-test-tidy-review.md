---
id: T-1136
title: Tidy contract and edge tests from review
kind: task
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/minigames/allGames.contract.test.ts, src/game/minigames/reducedMotion.contract.test.ts, src/game/minigames/heldKey.contract.test.ts, src/core/factBookEdges.test.ts]
---
## Goal
Test-only, from review. (1) allGames: comment tying hintShown to the snapshot line format. (2) reducedMotion: drop the dead SceneCase.miniGameId overwrite and the pointless MINIGAME_SCENES copy. (3) heldKey: reuse ARROWS instead of ARROW_KEYS, un-export docKeys. (4) factBookEdges: remove the conditional withFacts assertion that duplicates the check above it. Acceptance: gate green, no behaviour change.
