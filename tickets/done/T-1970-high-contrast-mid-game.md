---
id: T-1970
title: Mini-games follow high contrast when it is switched on mid-game
kind: epic
status: done
chapter: all
parent: T-1933
priority: normal
size: L
model: sonnet
depends: [T-1943, T-1946, T-1947, T-1953, T-1956, T-1957, T-1958]
---

## Goal

Every mini-game with its own high-contrast drawing reads `data-high-contrast` once, when it is built. A player who turns the setting on or off from the pause menu keeps the old drawing until the game is rebuilt. The new art makes the two looks differ more. Found by reading the code in the leak review of T-1942 and T-1944; not reproduced in a browser.

Games: barcode, dodge, force, fossils, fusion, platformer, ratio, redshift, spinpair, string, timing, zone.

## Acceptance

- [x] Turning the setting on, and off again, from the pause menu changes the running game to the matching look, with no restart and no lost progress.
- [x] Nothing is left watching after the scene shuts down.
- [x] A contract test over every game above that fails without the change.

## Notes / DO NOT

- Plan first: one shared watcher that calls each game back is likely better than twelve copies. Split into sub-tickets with exact files before building.
- Baked pictures come from `src/game/minigames/stillArt.ts`; the sky (`miniGameSky.ts`) already follows the setting through CSS.
- `StringGame.ts` (T-1946): in high contrast, friends not reached yet no longer have a white outline, as the old beads did. Give them one.
- Split on 2026-12-27 into T-1992 (shared hook), T-1993 to T-2000 (the games) and T-2001 (contract test).

## Results

Done through T-1992 to T-2001 and the follow-ups T-2006 to T-2008. `watchHighContrast()` in `MiniGameScene` calls
`onHighContrastChange` on the running game, and the contract test from T-2001 covers the 12 games in both directions.
