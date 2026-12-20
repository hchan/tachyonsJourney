---
id: T-1665
title: ZoneBand push mode fires on pointerupoutside and clears a stale drag on blur
kind: bug
status: ready
chapter: ch07-a-planet-called-earth
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1656]
files: [src/game/minigames/zone/ZoneBandGame.ts, src/game/minigames/zone/ZoneBandGame.test.ts]
---
## Goal
In push mode (ch07) the drag only listens for `pointerdown` and `pointerup` (ZoneBandGame.ts:186-196). A drag released outside the canvas fires no `pointerup`, so the kid's shot is silently lost. And `releaseHeldInput()` (ZoneBandGame.ts:202-204) resets only `steer`, not `dragStart`, so after blur, pause or a hidden tab mid-drag the next `pointerup` shoots from the old start point.
- Also listen for `pointerupoutside` with the same handler, and remove it in the teardown, as DodgeGame (dodge/DodgeGame.ts:254-255) and StringGame (string/StringGame.ts:258-259) do.
- `releaseHeldInput()` also sets `dragStart = null`.

## Acceptance
- Test (a): push mode, pointerdown, fire the game blur, then pointerup. Expect no shot and `dragStart === null`. Fails first.
- Test (b): pointerdown, then `pointerupoutside` at a later x. Expect exactly one shot. Fails first.
- Teardown removes all three listeners (existing teardown test still passes).
- Whole-folder vitest on src/game, typecheck, lint pass. code-reviewer and three-disposal-reviewer afterwards.
