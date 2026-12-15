---
id: T-1363
title: Fix TESTING and AUDIENCE overclaims about hints.test.ts
kind: docs
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: [T-1360]
files: [docs/TESTING.md, docs/AUDIENCE.md]
---
## Goal
Docs review of T-1357 found overclaims. (1) TESTING.md ~line 73 says each test proves its rule on a planted bad sample; hints.test.ts has no planted case, so say "most tests" (emptyText, idHygiene, miniGameCopy, structure, storyStepRefs, kindCopy do). (2) TESTING.md ~line 68 calls hints "kind" but hints.test.ts checks only non-blank, distinct from howToPlay, at most 30 words and a try-again cue; shame words are checked in miniGameCopy.test.ts and kindCopy.test.ts. (3) AUDIENCE.md ~line 42: do not imply hints.test.ts proves "never shame"; list what each test checks. Minor: name the real KNOWN / KNOWN_PROBLEMS / KNOWN_FAILURES shapes and that storyStepRefs has KNOWN_CHOICE_IDS instead; say choice ids are checked against that list; link the Fact tags/Ids/Resolution rows to the Story structure lint section instead of repeating; note bonusIds is optional; mark string memories "(empty today)". Describe only what exists in code.
