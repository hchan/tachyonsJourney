---
id: T-0815
title: Tests stop pinning ch10 as a placeholder
kind: task
status: ready
chapter: ch10
parent: T-0812
priority: high
size: M
model: sonnet
depends: []
files: [src/story/chapters/index.test.ts, src/story/chapterFlow.test.ts, src/game/minigames/string/beads.test.ts, src/story/gameTips.test.ts, src/story/miniGameCopy.test.ts, src/story/discoveries.test.ts, src/core/chapterSelect.test.ts, src/game/Director.test.ts]
---
## Goal
These tests assert the real ch10 is a placeholder, so they break once ch10 becomes a draft. Make them status-neutral:
- Test placeholder behaviour with a fixture chapter (`{ ...CHAPTERS[0], status: 'placeholder' }`).
- index.test keeps the id and display number 10 and drops the status and family checks.
- gameTips skips ch01 by name plus any placeholder.
- miniGameCopy exempts specs with `family === 'placeholder'` instead of the id `ch10.game`.
- Director.test (around line 483) uses a fixture placeholder chapter.
## Acceptance
- [ ] Before: with ch10 temporarily set to `status: 'draft'` locally (not committed), at least 6 of these files fail.
- [ ] After: all 8 pass with ch10 as placeholder and as a temporary draft. `corepack pnpm gate` exits 0.
## Notes / DO NOT
Commit no change to ch10 data. Do not weaken checks; move them onto fixtures.
