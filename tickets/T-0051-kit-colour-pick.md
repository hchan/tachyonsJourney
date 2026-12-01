---
id: T-0051
title: Mini-game: find Garry by wavelength (ch4)
kind: feature
status: done
chapter: ch04
parent: T-0046
size: S
model: sonnet
depends: [T-0025, T-0080, T-0081]
files: [src/game/minigames/colourpick/**]
---
## Goal
Pick the green photon among near wavelengths; shape or pattern cue too, never colour alone.

## Acceptance
- [x] Colour-blind check recorded (src/core/colourpick.test.ts: Garry is the only star, so shape alone identifies him).

Done by T-0051 (181f781, merge 7b3f58b); ch04 uses it in src/game/scenes/minigameMap.ts.
