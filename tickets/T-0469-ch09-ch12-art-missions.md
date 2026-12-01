---
id: T-0469
title: Ch09, ch11, ch12: art and mission polish
kind: content
status: ready
chapter: none
size: S
model: sonnet
priority: normal
parent: T-0466
depends: [T-0437, T-0438, T-0467]
files: [src/story/chapters/ch09-smartest-man.ts, src/story/chapters/ch11-war-within-the-universe.ts, src/story/chapters/ch12-you-found-me.ts, src/story/chapters/ch09-ch12-art.test.ts]
---

## Goal

- Art: ch09 `planet`, cast `tachyon`; ch11 `galaxies`, cast `tachyon`; ch12 `bigbang-glow`, cast `tachyon`, `tera`.
- ch09 mission: "until Einstein's model feels right" (README intent); keep the 2 : 5 rule in `howToPlay`.
- ch12 mission: "Follow the string back to where it all began." Do not touch ch12's steps (choose-your-ending, T-0445, edits them later).
- New test for the art and missions. The existing ch09 2 : 5 test and `ch11-war-within-the-universe.test.ts` still pass.

Story text: ages 9-13, warm, README voice, no new lint-allow entries (T-0435 owns that folder). Every science claim carries a tag (established / best-idea / what-if). Check the backdrop and cast ids on master (`src/three/stages/backdrops.ts`, `src/three/cast/castLooks.ts`) before using them. Chapter 10 stays a placeholder. Do NOT run Prettier outside these files.

## Acceptance

- New tests fail first, then pass. `corepack pnpm gate` exits 0 (run the whole gate: walkthrough and progression tests count steps).
- science-fact-checker and dialogue-tone-editor run after the build (main session).
