---
id: T-0682
title: Show the epilogue cards on the ending screen
kind: feature
status: ready
chapter: ch12
parent: none
priority: high
size: S
model: sonnet
depends: [T-0680, T-0681]
files: [src/game/scenes/EndingScene.ts, src/game/scenes/EndingScene.test.ts]
---
## Goal
In `EndingScene`, load `EpilogueCards` lazily with `import()`, the same way it loads `EndingsFoundList`. Put it in a new slot below the found list, and build it from `epilogueCards(ending.id, found)`.

- If the import fails, the screen still works without the cards.
- Focus still starts on "Try another ending".
- Teardown destroys the cards, and a late import after shutdown mounts nothing (the existing `runId` guard).

Rules for this ticket: tests are written first and must fail before the code exists. Do NOT run Prettier outside these files.
## Acceptance
- [ ] Tests fail first. They cover: the cards show for every ending, focus order is unchanged, and after shutdown no node is left, including when shutdown happens during the import.
- [ ] `corepack pnpm gate` exits 0, and the build shows no new entry-chunk growth (no INEFFECTIVE_DYNAMIC_IMPORT warning).
- [ ] code-reviewer passes
## Notes / DO NOT
- Do not touch `src/game/Director.ts` or `src/story/types.ts`.
