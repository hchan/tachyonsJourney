---
id: T-1146
title: Hint button works by keyboard in every mini-game
kind: task
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/hintButton.contract.test.ts]
---
## Goal
Test-only. Hint-button tests exist only for a stub, Ratio and attemptPanel. Add a cross-game contract (follow allGames.contract.test.ts and its broken-stub self-check): the Hint button is present, visible and named before any miss; Enter on it shows the hint and reports nothing; pressing it again or Close hides the hint and refocuses Hint; failedAttempts stays 0. Acceptance: a deliberately broken stub (no button, or Close not refocusing) turns it red.
