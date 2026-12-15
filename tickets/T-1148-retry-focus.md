---
id: T-1148
title: Focus lands on a live control after Try again
kind: task
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: [T-1147]
files: [src/game/minigames/MiniGameScene.ts, src/game/minigames/allGames.contract.test.ts]
---
## Goal
retry() hides the panel while Try again holds focus, so keyboard focus drops to body in most games (only FusionGame refocuses, lines ~176-208). Add a contract check that after missed() then Try again, document.activeElement is a visible control in every game, then make the base retry() move focus to the Hint button (default; the game's first control if there is no Hint button). Run three-disposal-reviewer after. Acceptance: contract red before the fix, green after.
