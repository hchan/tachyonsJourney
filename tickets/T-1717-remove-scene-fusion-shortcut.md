---
id: T-1717
title: Remove the ?scene=fusion shortcut from the public build
kind: bug
status: ready
chapter: none
parent: none
priority: high
size: S
model: sonnet
depends: []
files: [src/game/boot.ts, src/game/boot.test.ts, src/game/minigames/fusion/FusionGame.ts]
---
## Goal
`src/game/boot.ts` (~line 169) reads `?scene=fusion` without checking `deps.dev`, unlike `?minigame=` (~line 124). Preload then starts the Fusion scene directly (`PreloadScene.ts` ~127), outside the Director, so a player who wins or skips it may have nowhere to go. `FusionGame.ts` (~lines 30-40) also carries fallback mission text in scene code, against the "story text lives in data" rule.
`?minigame=ch02` already covers the dev need. Remove the `?scene=` shortcut and the scene-code fallback text that only it used.

## Acceptance
- [ ] Fails first: a `boot.test.ts` case boots with `dev: false` and `?scene=fusion` and asserts no start scene is forced (and the Director flow starts normally). It fails before the change.
- [ ] Same with `dev: true`: `?scene=fusion` is ignored (the shortcut is gone, not dev-gated).
- [ ] `FusionGame.ts` has no capitalised sentence literals left for the removed fallback; it still works when started by the Director.
- [ ] `corepack pnpm test`, typecheck, lint, depcruise pass.

## Notes / DO NOT
- If `PreloadScene.ts` or a doc test needs changing to remove the path, STOP and report (docs are T-1719's job).
- Do not touch `src/game/Director.ts`.
