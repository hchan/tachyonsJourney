---
id: T-0470
title: Story flow guard test
kind: test
status: ready
chapter: none
size: XS
model: sonnet
priority: low
parent: T-0466
depends: [T-0467, T-0468, T-0469]
files: [src/story/chapterFlow.test.ts]
---

## Goal

One new test file: every non-placeholder chapter has art; every hint offers another try (no game over); a story or facts step follows the game step (ch03 listed as an exception with a comment); ch10 stays `placeholder` with no facts.

Story text: ages 9-13, warm, README voice, no new lint-allow entries (T-0435 owns that folder). Every science claim carries a tag (established / best-idea / what-if). Check the backdrop and cast ids on master (`src/three/stages/backdrops.ts`, `src/three/cast/castLooks.ts`) before using them. Chapter 10 stays a placeholder. Do NOT run Prettier outside these files.

## Acceptance

- New tests fail first, then pass. `corepack pnpm gate` exits 0 (run the whole gate: walkthrough and progression tests count steps).
- science-fact-checker and dialogue-tone-editor run after the build (main session).
