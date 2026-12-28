---
id: T-1968
title: Stop drawing the unused balls under Harry and Helen in the fusion game
kind: task
status: ready
chapter: ch02
parent: T-1933
priority: low
size: M
model: sonnet
depends: [T-1942]
files: [src/game/actors/Hydrogen.ts, src/game/actors/Hydrogen.test.ts, src/game/minigames/fusion/FusionGame.ts, src/game/minigames/fusion/FusionGame.test.ts]
---

## Goal

`Hydrogen.ts` still draws a red proton and a grey second dot. The fusion game now draws cast pictures over both, so they are never seen. Stop drawing them; keep the electron, the movement and the tap area.

## Acceptance

- [ ] The actor adds no proton or second-dot picture, and a test that fails without the change shows it.
- [ ] The game looks, moves and takes taps as before, in normal and high contrast.

## Notes / DO NOT

- The actor's movement, electron depth and high-contrast outlines read the proton picture today, so they need another source for position and depth.
- DO NOT change rules, hit areas, speeds or wording.
