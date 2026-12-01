---
id: T-0468
title: Ch06 and ch08: payoff beats, ch08 controls, art
kind: content
status: ready
chapter: none
size: S
model: sonnet
priority: high
parent: T-0466
depends: [T-0437, T-0467]
files: [src/story/chapters/ch06-circle-of-life.ts, src/story/chapters/ch08-dinosaurs-to-mammals.ts, src/story/chapters/ch06-ch08-outro.test.ts]
---

## Goal

- After the mini-game: ch06 an escape beat (faster than light, Tachyon slips free of the horizon; tag what-if), ch08 a "Molly is home" beat.
- ch08 `howToPlay` names the controls (read `src/game/minigames/platformer/PlatformerGame.ts`, do not edit it).
- Art: ch06 `planet`, cast `tachyon`, `garry-green`; ch08 `planet`, cast `tachyon`.
- New test: a story step follows the game step, and art exists.

Story text: ages 9-13, warm, README voice, no new lint-allow entries (T-0435 owns that folder). Every science claim carries a tag (established / best-idea / what-if). Check the backdrop and cast ids on master (`src/three/stages/backdrops.ts`, `src/three/cast/castLooks.ts`) before using them. Chapter 10 stays a placeholder. Do NOT run Prettier outside these files.

## Acceptance

- New tests fail first, then pass. `corepack pnpm gate` exits 0 (run the whole gate: walkthrough and progression tests count steps).
- science-fact-checker and dialogue-tone-editor run after the build (main session).
