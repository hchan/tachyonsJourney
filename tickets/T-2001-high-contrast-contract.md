---
id: T-2001
title: Contract test for high contrast switched mid-game
kind: test
status: ready
chapter: all
parent: T-1970
priority: normal
size: S
model: sonnet
depends: [T-1993, T-1994, T-1995, T-1996, T-1997, T-1998, T-1999, T-2000]
files: [src/game/minigames/highContrast.contract.test.ts, src/game/minigames/platformer/PlatformerGame.test.ts, src/game/minigames/fossils/FossilLayersGame.test.ts, src/game/minigames/zone/ZoneBandGame.test.ts, docs/TESTING.md]
---

## Goal

One contract test, driven through the real `data-high-contrast` attribute and a fake observer, over the 12 games with their own high-contrast drawing: barcode, dodge, force, fossils, fusion, platformer, ratio, redshift, spinpair, string, timing, zone.

## Acceptance

- [ ] For each game: the drawing changes, progress is kept, there is still one live region, and nothing is left watching after shutdown.
- [ ] A deliberately broken stub fails, as in `reducedMotion.contract.test.ts`, and so does any game with its hook removed.
- [ ] `docs/TESTING.md` names the new file (a docs test requires it); gate green.
- [ ] From the T-1999 leak review, in `PlatformerGame.test.ts`: high contrast on, "Try it easier", then off paints the easier level; and two restarts after a switch leave no extra pictures or textures.
- [ ] From the T-2006 leak review, in `FossilLayersGame.test.ts`: after a switch, a retry leaves the cards looking as in a fresh game.
- [ ] From the T-1997 leak review, in `ZoneBandGame.test.ts`: a shutdown while in high contrast leaves no pictures, textures or Graphics.
- [ ] In the contract test, each game is also restarted after a switch, and nothing extra is left.
