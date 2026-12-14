---
id: T-0987
title: Wire the pause menu's current mission
kind: feature
chapter: none
parent: T-0982
status: dropped
priority: normal
size: S
model: sonnet
depends: [T-0982]
files: [src/game/shell.ts, src/game/shell.test.ts, src/game/Director.ts]
---
## Goal
`PauseMenu` now takes `getMission?: () => string | null` (T-0982). The shell's Director handle only exposes `chapterId` and `stepIndex`, not whether the player is inside a mini-game, so it cannot tell which `MiniGameSpec.mission` applies. Add to the Director (shared file, one agent only) a read-only `currentMission(): string | null` that returns the active mini-game's `mission`, or null outside a mini-game, then pass `getMission: () => director.currentMission()` in `shell.ts`.
## Acceptance
- [ ] Test (fails first): in a mini-game the pause dialog shows "Your mission: ..."; on a story beat it shows nothing.
- [ ] `corepack pnpm gate` exits 0.

## Notes
Already done by T-0990.
