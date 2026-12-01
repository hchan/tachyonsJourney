---
id: T-0252
title: Wire ch03, ch08 and ch12 to real mini-game scenes
kind: feature
status: draft
chapter: none
size: S
model: sonnet
depends: [T-0050, T-0086]
files: [src/game/scenes/keys.ts, src/game/scenes/minigameMap.ts, src/game/scenes/minigameMap.test.ts, src/game/scenes/lazyScenes.ts, src/game/scenes/lazyScenes.test.ts, docs/story/MINIGAME-PLAN.md]
---

## Goal
Add Platformer and StringPath scene keys and lazy loaders; map the ch03, ch08 and ch12 mini-game ids. Director, main.ts and chapters/index.ts are not edited.

## Acceptance
- [ ] New test: every non-placeholder chapter maps to a scene key other than SceneKey.MiniGame (fails today on ch03, ch08, ch12).
- [ ] Walkthrough test still passes. Gate green.
