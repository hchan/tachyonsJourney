---
id: T-1876
title: The fallback mini-game no longer pulls the mini-game base into the startup chunk
kind: bug
status: dropped
chapter: none
parent: none
priority: high
size: S
model: sonnet
depends: []
files: [src/game/minigames/PlaceholderMiniGame.ts, src/game/minigames/PlaceholderMiniGame.test.ts, src/game/scenes/registry.test.ts, src/game/minigames/textScale.test.ts, src/game/noGameOverMisses.doc.test.ts, docs/BUNDLE-SIZE.md, docs/MINIGAMES.md, docs/ACCESSIBILITY.md, docs/NO-GAME-OVER.md, docs/adr/0004-minigame-contract.md]
---
## Goal
The push gate is red: the entry chunk is 37.23 kB gzip against a budget of 36.15 kB. Every real mini-game loads on demand, but `registry.ts` imports `PlaceholderMiniGame` statically, and it extends `MiniGameScene`, which imports `attemptPanel`. So both appear to be in the startup chunk only because of the placeholder.

Make the placeholder a small standalone `Phaser.Scene` that keeps the shared contract. It must stay always loaded: it is the fallback when a mini-game chunk fails to load (`fallbackKey` in `lazyScenes.ts`).

## Acceptance
- [ ] `PlaceholderMiniGame` does not extend or import `MiniGameScene` or `attemptPanel` (type-only imports are fine). It shows "This game is coming soon." and Continue inside a stage frame (`createStageFrame`), with focus on Continue.
- [ ] Continue calls `onFinish` once with `outcome: 'skipped'`, `failedAttempts: 0` and the right chapter and mini-game ids. A second press does nothing.
- [ ] Shutdown and destroy remove the DOM, the frame and all listeners. Tests cover two restarts, and a second `init`/`create` without a shutdown.
- [ ] A test that fails without the change walks the static, non-type imports from `registry.ts` and finds neither `MiniGameScene.ts` nor `attemptPanel.ts`.
- [ ] The existing `lazyScenes` tests still pass: a failed chunk still falls back to the placeholder.
- [ ] After `build`, the size check passes with the entry budget unchanged. Report the entry gzip size before and after, and update the measured figure in `docs/BUNDLE-SIZE.md`.
- [ ] Docs that describe the placeholder match what it now does.
- [ ] Gate green.

## Notes / DO NOT
- DO NOT raise any budget in `tools/ci/size-check.ts`. If the entry is still over, stop and report what else is in it.
- DO NOT edit `MiniGameScene.ts` (T-1865 has it), `Director.ts` or `src/story/types.ts`.
- DO NOT make the placeholder lazy: it would then fail in the same way as the chunk it stands in for.
- The Hint button and mission line go away on this screen: there is no game to play there.

Dropped 2026-12-24: the owner dropped the startup size limit (T-1879), so nothing is blocked. The analysis above still holds if the startup file ever needs to shrink.
