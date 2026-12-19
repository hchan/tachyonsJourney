---
id: T-1537
title: Platformer (ch03, ch08) honours high contrast
kind: code
chapter: none
status: ready
priority: normal
size: S
model: sonnet
parent: none
depends: []
files: [src/game/minigames/platformer/PlatformerGame.ts, src/game/minigames/platformer/PlatformerGame.test.ts]
---
## Goal
Platforms 0x8a8aff on 0x10163a (PlatformerGame.ts ~l.296-300) are about 5.8:1, under the 7:1 high-contrast target, and the scene ignores `data-high-contrast`. Read it once in build() as DodgeGame does; when on, draw platforms white with a 3 px outline on a black background, and the player and goal with bright, distinct outlines. Normal mode unchanged. No text changes (win lines are a separate owner question).
## Acceptance
- Fails first: a test that high contrast draws platforms in white (or a colour at 7:1 or more on the background) and normal mode keeps 0x8a8aff.
- The gate is green. Fails-first proof only in a copy under ~/.scratch, never in place.
