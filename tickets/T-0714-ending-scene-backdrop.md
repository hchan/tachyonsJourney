---
id: T-0714
title: Ending screen shows its ending's backdrop
kind: feature
status: ready
chapter: ch12
parent: none
priority: normal
size: S
model: sonnet
depends: [T-0682, T-0713]
files: [src/game/scenes/EndingScene.ts, src/game/scenes/EndingScene.test.ts, src/game/scenes/EndingScene.memory.test.ts]
---
## Goal
`EndingScene` mounts the T-0713 backdrop through a `ThreeStage`, the same way `TitleScene` does. The DOM text and focus order stay unchanged.
## Acceptance
- [ ] The memory test shows `renderer.info.memory` returns to its earlier value after shutdown, including when shutdown happens during mount.
- [ ] three-disposal-reviewer passes. `corepack pnpm gate` exits 0.
## Notes / DO NOT
- T-0682 is in flight on this file. Start only after it lands.
