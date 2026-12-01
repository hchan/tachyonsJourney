---
id: T-0471
title: Bring docs/story up to date
kind: docs
status: ready
chapter: none
size: S
model: sonnet
priority: normal
parent: T-0466
depends: [T-0467, T-0468, T-0469, T-0424]
files: [docs/story/CHAPTERS.md, docs/story/CAST.md, docs/story/ENDINGS.md]
---

## Goal

- CHAPTERS.md: replace the "no chapter is built" status line and the Status column (built and wired, or placeholder); fix the ch09 row (title, era "Late 1800s to 1930s", 2 : 5), the ch05-07 eras, ch07 zone mode "push"; add an art column; drop T-0041 notes already fixed.
- CAST.md: mark Molly and Einstein as "no cast id yet".
- ENDINGS.md: the four endings marked `draft` are `written` in `src/story/endings.ts`; fix them.
- Docs describe only what exists; mark the rest `(planned)`. Run docs-reviewer.

Story text: ages 9-13, warm, README voice, no new lint-allow entries (T-0435 owns that folder). Every science claim carries a tag (established / best-idea / what-if). Check the backdrop and cast ids on master (`src/three/stages/backdrops.ts`, `src/three/cast/castLooks.ts`) before using them. Chapter 10 stays a placeholder. Do NOT run Prettier outside these files.

## Acceptance

- New tests fail first, then pass. `corepack pnpm gate` exits 0 (run the whole gate: walkthrough and progression tests count steps).
- science-fact-checker and dialogue-tone-editor run after the build (main session).
