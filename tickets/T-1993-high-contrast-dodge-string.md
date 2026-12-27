---
id: T-1993
title: Dodge and string games follow high contrast mid-game
kind: bug
status: ready
chapter: all
parent: T-1970
priority: normal
size: M
model: sonnet
depends: [T-1992]
files: [src/game/minigames/dodge/DodgeGame.ts, src/game/minigames/dodge/DodgeGame.test.ts, src/game/minigames/string/StringGame.ts, src/game/minigames/string/StringGame.test.ts]
---

## Goal

Override `onHighContrastChange` (T-1992) so that turning high contrast on or off from the pause menu changes the running game to the matching look at once, keeping the round, score, positions, focus and live text.

## Acceptance

- [ ] In each game's test: build, make some progress, call the hook on and then off without calling `update()`. The drawing matches a fresh build in that mode and progress is unchanged. Do the same after a win.
- [ ] Repeated switching leaves no extra pictures, textures, nodes or listeners; shutdown removes everything.
- [ ] Pictures before and after switching, in both directions, from the real pause menu; gate green.

## Notes / DO NOT

- The menu pauses the scene, so no `update()` runs: repaint synchronously from the hook.
- After destroying a `StillArt`, drop its handle: `copy()` then throws.
- DO NOT restart the scene, or change rules, wording, hit areas, focus order or text layout.
- Line numbers were read on 2026-12-27 and may have moved. Found by reading, not reproduced.
- Dodge (`DodgeGame.ts:214,325`): `draw` needs the leader and near values; store them and redraw with `dt` 0.
- String (`StringGame.ts:529,600`): redraw. Its reduced-motion hook skips the state after a win (`:958`); this one must not.
- String: in high contrast, give friends not reached yet a white outline, as the old beads had (lost in T-1946).
