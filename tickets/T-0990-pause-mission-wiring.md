---
id: T-0990
title: Wire the pause menu's current mission (re-files draft T-0987)
kind: feature
chapter: none
parent: none
status: ready
priority: high
size: S
model: sonnet
depends: [T-0982]
files: [src/game/shell.ts, src/game/shell.test.ts, src/game/Director.ts, src/game/Director.test.ts]
---
## Goal
Re-files T-0987 (left as draft on master) as ready; main-session decision 2026-12-02. `PauseMenu` takes `getMission?: () => string | null` (T-0982). Add to the Director (shared file; this is the only ticket on it) a read-only `currentMission(): string | null` returning the active mini-game's `MiniGameSpec.mission`, or null outside a mini-game, and pass `getMission: () => director.currentMission()` in `shell.ts`.
## Acceptance
- [ ] Test (fails first): in a mini-game the pause dialog shows "Your mission: ..."; on a story beat it shows nothing.
- [ ] `corepack pnpm gate` exits 0.
## Notes
"Your mission: ..." is a draft string for the owner (already in PauseMenu). Do not change the Director's flow, only add the accessor.
