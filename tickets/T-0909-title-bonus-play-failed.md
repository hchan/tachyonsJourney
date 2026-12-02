---
id: T-0909
title: Title Explore hub handles a bonus game that does not start
kind: bug
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/scenes/TitleScene.ts, src/game/scenes/TitleScene.test.ts]
---
## Goal
From the code-reviewer's check of T-0675: `TitleScene.ts` (~:514-517) `onPlay` closes the Explore hub and then ignores the boolean that `Director.playBonus(id)` returns. When it returns false (unknown id, unfinished or placeholder chapter, the chapter's own game), the hub vanishes, nothing starts, and focus is lost. Fix: on false, set the hub's status text to a new `bonusFailed` string kept next to `creditsFailed` ("That game is not ready yet. Try again later." — draft for owner, ≤ 25 words), and move focus back to the "Explore the universe" opener (or keep the hub open, whichever matches the creditsFailed pattern).
## Acceptance
- [ ] Test (fails first): with `playBonus` stubbed to return false, the status shows the bonusFailed text and focus lands on the opener; with true, behaviour is unchanged.
- [ ] `corepack pnpm gate` exits 0. (Main session runs code-reviewer, three-disposal-reviewer and dialogue-tone-editor.)
## Notes / DO NOT
Do not edit Director.ts.
