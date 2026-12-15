---
id: T-1179
title: One shared shame-word pattern for all copy checks
kind: test
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/core/kindWords.ts, src/core/kindWords.test.ts, src/story/miniGameCopy.test.ts, src/story/gameTips.test.ts]
---
## Goal
miniGameCopy.test.ts (hints: fail/lose/wrong/bad/game over) and gameTips.test.ts (own list, adds lost but not losing) use different lists. Export one pattern from src/core/kindWords.ts (the union, with word-form variants like lose/losing/lost) and import it in both. Do not remove any word either list had. Add kindWords.test.ts. Red first: a hint saying 'You lost it' must fail the hint check once the test case is added.
