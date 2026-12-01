---
id: T-0148
title: Placeholder mini-game reports skipped with a coming-soon message
kind: bug
status: review
chapter: all
parent: none
size: S
model: sonnet
depends: []
files: [src/game/minigames/MiniGameScene.ts, src/game/minigames/PlaceholderMiniGame.ts, src/game/minigames/PlaceholderMiniGame.test.ts]
---
## Goal
Chapters 3, 8, 10 and 12 use the placeholder, whose Done button reports won. Add MiniGameFlow.unavailable(): reports skipped once with failedAttempts 0 (do not loosen skip(), which needs 2 fails). The placeholder shows the Mission, 'This game is coming soon.' and a Continue button calling it.

## Acceptance
- [ ] Test: unavailable() emits one skipped result, failedAttempts 0; a second call emits nothing.
- [ ] Test: placeholder DOM says 'coming soon' and has no Done or Win button.
- [ ] walkthrough.test and noGameOver.test pass unchanged; check:post-merge green.
Owner question: should a placeholder skip look different from a real skip on the result screen and in saves?
