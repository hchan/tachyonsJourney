---
id: T-1950
title: Match the leftover black backings to the deep-blue page
kind: task
status: draft
chapter: all
parent: T-1933
priority: low
size: M
model: sonnet
depends: [T-1934]
files: [src/game/minigames/redshift/RedshiftGame.ts, src/game/minigames/redshift/RedshiftGame.test.ts, src/game/minigames/kitchen/StarKitchenGame.ts, src/game/minigames/kitchen/StarKitchenGame.test.ts, src/game/minigames/force/ForceGame.ts, src/game/minigames/force/ForceGame.test.ts, src/game/scenes/TitleScene.ts, src/game/scenes/TitleScene.test.ts]
---

## Goal

T-1934 changed the page from black to `#0B0E2A`. A few solid backings still paint pure black, so they can show as black strips on the new page: the Redshift sticky bar and scrollbar track, the Star Kitchen sticky status line, the Force game's panel in its cramped layout, and the title's plain star field (drawn when 3D cannot start).

## Acceptance

- [ ] Those backings use the page colour outside high contrast; high contrast keeps black.
- [ ] Text contrast on them stays at least 4.5:1.
- [ ] Screenshots at 640x360 with the largest text show no black strip.

## Notes / DO NOT

- Found by reading the code; these layouts were not seen on screen.
- Leave the Big Bang and the trailer black: space is meant to be dark there.
