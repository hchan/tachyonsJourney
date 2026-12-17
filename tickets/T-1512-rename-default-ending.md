---
id: T-1512
title: rename CANONICAL_ENDING to DEFAULT_ENDING
kind: code
chapter: none
status: ready
priority: low
size: M
model: sonnet
depends: []
files: [src/core/progression.test.ts, src/core/saveMigrate.test.ts, src/core/chapterSelect.test.ts, src/core/progression.ts, src/core/contracts.test.ts, src/game/Director.ts, src/game/walkthrough.test.ts, src/game/noGameOver.test.ts, src/game/Director.test.ts, src/game/ui/ChapterSelectPanel.test.ts, src/three/stages/endingBackdrops.test.ts, src/three/stages/endingBackdrops.ts, src/story/endings.ts, src/story/endingChoices.test.ts, src/story/endings.test.ts, src/story/epilogueCards.ts, src/story/endingChoicesGraph.test.ts, src/story/types.ts, src/story/endingChoices.ts, src/story/epilogueCards.test.ts, src/story/chapters/ch12-you-found-me.ts, docs/GAME-DESIGN.md, docs/ENDINGS.md, docs/story/ENDINGS.md]
---
## Goal
Owner approved the rename on 2026-12-17; the docs already say "default". A pure mechanical rename: no behaviour change.
- Rename the identifier `CANONICAL_ENDING` to `DEFAULT_ENDING` everywhere in the files list (`git grep -n CANONICAL_ENDING` finds them; do it with a scripted replace, then check the diff is only that token).
- Also reword the stale "canonical" comment in src/story/types.ts (~line 46) to "default"; comment only. This ticket is the single writer on types.ts and Director.ts.
- Test and docs names that contain the word follow the rename. No saved-data keys or string values may change: if the token appears inside a stored string or a save key, stop and report.
- If `git grep -n CANONICAL_ENDING` still finds a file outside the list, stop and report.
Acceptance: `git grep -n CANONICAL_ENDING` is empty; gate green.
