---
id: T-0915
title: ch03 Garry steps from gamma to green light as he climbs
kind: feature
status: ready
chapter: ch03
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/platformer/PlatformerGame.ts, src/game/minigames/platformer/PlatformerGame.test.ts, src/core/platformerLevels.ts, src/core/platformerLevels.test.ts]
---
## Goal
README (~:75-83): Garry the gamma ray loses energy on his way out of the Sun and arrives as green light. The ch03 Platformer level never shows this. Add to the ch03 level data an ordered list of stages (Gamma, X-ray, Ultraviolet, Green light) tied to climb progress, and in the game show the current stage as a text label (DOM/live region on change, not colour only). Story simplification (real sunlight is thermalised over many steps; tag `best-idea`-style simplification in a comment and keep wording simple). Labels "draft for owner".
## Acceptance
- [ ] Tests (fail first): stages are in order and only on ch03; the label advances with progress and posts one live line per change; other levels unchanged.
- [ ] `corepack pnpm gate` exits 0. (Main session runs science-fact-checker and three-disposal-reviewer.)
