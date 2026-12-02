---
id: T-0919
title: Wire the friends panel into the title scene's Explore hub
kind: feature
status: ready
chapter: none
parent: T-0917
priority: normal
size: S
model: sonnet
depends: [T-0917]
files: [src/game/scenes/TitleScene.ts, src/game/scenes/TitleScene.test.ts]
---
## Goal
T-0917 added `friendsCompleted` to `openExplorePanel` options; the "Friends you have met" button shows only when it is set. Pass the save's `completedChapters` from TitleScene (next to `bonus`) so players see it. TitleScene was outside T-0917's files.
## Acceptance
- [ ] Test: the Explore hub opened from the title offers the Friends button; `corepack pnpm gate` exits 0.
