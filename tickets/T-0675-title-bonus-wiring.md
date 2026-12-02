---
id: T-0675
title: Title passes bonus state to Explore and reopens Explore after a bonus game
kind: feature
status: ready
chapter: none
parent: T-0448
priority: high
size: S
model: sonnet
depends: [T-0673, T-0674, T-0732]
files: [src/game/scenes/TitleScene.ts, src/game/scenes/TitleScene.test.ts]
---
## Goal
Read `node_modules/phaser/skills/scenes/SKILL.md` first. `openExploreLazy` and `onExplore` pass `bonus: { completed: d2.state.completedChapters, onPlay: (id) => { closeOpen(); d2.playBonus(id); } }`. `init(data)` reads `reopen`, and resets it on every start because Phaser reuses the scene instance. When `reopen === 'explore'`, Title opens Explore once after `create`.
## Acceptance
- [ ] Tests written first: starting Title with `{ reopen: 'explore' }` opens Explore once, a plain start does not, and shutdown cancels a pending open.
- [ ] `corepack pnpm gate` exits 0, including the entry budget (keep the added code under about 150 B gzip).
