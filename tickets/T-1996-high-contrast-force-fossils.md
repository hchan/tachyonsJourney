---
id: T-1996
title: Force and fossil games follow high contrast mid-game
kind: bug
status: ready
chapter: all
parent: T-1970
priority: normal
size: M
model: sonnet
depends: [T-1992, T-1984, T-1985]
files: [src/game/minigames/force/ForceGame.ts, src/game/minigames/force/ForceGame.test.ts, src/game/minigames/fossils/FossilLayersGame.ts, src/game/minigames/fossils/FossilLayersGame.test.ts]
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
- Force (`ForceGame.ts:578,654-687`): repaint the mark and wire, and update the solid back behind the cramped mission line. Handle a wobble that is running.
- Fossils (`FossilLayersGame.ts:681-685`): `artKey` ignores contrast, so repaint directly.
