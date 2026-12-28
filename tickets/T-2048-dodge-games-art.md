---
id: T-2048
title: The two dodge games get a richer sky, bigger characters and a tidier text panel
kind: task
status: ready
chapter: ch01
parent: T-1933
priority: high
size: M
model: sonnet
depends: []
files: [src/game/minigames/dodge/DodgeGame.ts, src/game/minigames/dodge/DodgeGame.test.ts]
---

## Goal

`game-ch01.game` is nearly empty, the characters are tiny, and a full-width text band with yellow lines covers part of the
play area and hides a clump. `game-ch11.game` is similarly bare.

- Chapter 1: soft hot clumps with a glowing heart and a warm young-universe haze. Chapter 11: rounded asteroids with a lit
  upper left and cool rim, and a far star that reads as the goal.
- Draw the characters larger, with a soft halo, while every collision radius stays the same. The true hit size must stay
  honest: a picture may not look hit when it is not, so keep the solid body close to the hit radius and let the halo do the rest.
- The text sits on a rounded panel only as wide as its words, on the shared navy, and no clump is drawn hidden under it.
- The progress bar does not sit behind the sound caption.

## Acceptance

- [ ] Collision radii, speeds, spawn rules and the seed's results are unchanged (existing tests untouched).
- [ ] At each picture size no rock or clump that can hit the player is hidden by the text panel, or the panel is see-through enough to see it.
- [ ] Still shapes are baked through `stillArt.ts` and not repainted each frame; nothing is left after two restarts.
- [ ] High contrast stays plain and switches mid-game.
- [ ] Frame rate measured old and new back to back: no more than 5 fps slower in software drawing.
- [ ] Before and after pictures at 1280x720, 640x360 and 480x270, plus largest text and high contrast at 1280x720, opened and judged by the builder.

## Notes / DO NOT

- If the caption or panel is owned by a shared file, stop and report the file.
- Do not change wording, rules, hit areas, focus order or text layout. Do not loosen an assertion.
