---
id: T-0467
title: Ch05 and ch07: payoff beats, controls wording, art
kind: content
status: ready
chapter: none
size: S
model: sonnet
priority: high
parent: T-0466
depends: []
files: [src/story/chapters/ch05-goldilocks-zone.ts, src/story/chapters/ch07-a-planet-called-earth.ts, src/story/chapterArt.test.ts, src/story/chapters/ch05-ch07-outro.test.ts]
---

## Goal

- Add a short story beat after each mini-game: ch05, they spot Donum (handover to ch06); ch07, Earth settles into the Goldilocks zone.
- ch07 `howToPlay` names the real controls (read `src/game/minigames/zone/ZoneBandGame.ts`, do not edit it).
- Art: ch05 backdrop `galaxies`, cast `tachyon`, `garry-green`; ch07 `planet`, cast `tachyon`.
- `chapterArt.test.ts`: check every chapter in `CHAPTERS` (not a hard-coded list): if it has art, every backdrop and cast id is known.

Story text: ages 9-13, warm, README voice, no new lint-allow entries (T-0435 owns that folder). Every science claim carries a tag (established / best-idea / what-if). Check the backdrop and cast ids on master (`src/three/stages/backdrops.ts`, `src/three/cast/castLooks.ts`) before using them. Chapter 10 stays a placeholder. Do NOT run Prettier outside these files.

## Acceptance

- New tests fail first, then pass. `corepack pnpm gate` exits 0 (run the whole gate: walkthrough and progression tests count steps).
- science-fact-checker and dialogue-tone-editor run after the build (main session).
