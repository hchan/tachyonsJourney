---
id: T-0051
title: Mini-game: find Garry by wavelength (ch4)
kind: feature
status: ready
chapter: ch04
parent: T-0046
size: S
model: sonnet
depends: [T-0025]
files: [src/game/minigames/colourpick/**]
---
## Goal
Pick the green photon among near wavelengths; shape or pattern cue too, never colour alone.

## Acceptance
- [x] Colour-blind check recorded (src/core/colourpick.test.ts: Garry is the only star, so shape alone identifies him).
