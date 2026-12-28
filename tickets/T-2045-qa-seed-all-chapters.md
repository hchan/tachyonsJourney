---
id: T-2045
title: QA saves for later chapters count the earlier chapters as done
kind: bug
status: ready
chapter: none
parent: T-1933
priority: normal
size: S
model: sonnet
depends: []
files: [tools/qa/suites/visual.ts, tools/qa/suites/visual.test.ts, tools/qa/visual.test.ts, tools/qa/suites/textmax.ts, tools/qa/suites/textmax.test.ts]
---

## Goal

`seedExpression()` in `tools/qa/suites/visual.ts` knows only chapters 1 to 6, so a save for chapters 7 to 11 has no
completed chapters. At step 0 that looks like a new game and the title shows no Continue. `ALL_BEFORE_CH12` in `textmax.ts`
leaves out chapter 9. Only test tools are affected, not players.

## Acceptance

- [ ] A seeded save lists every chapter before its own, for all 12 chapters. An unknown chapter still gives an empty list.
- [ ] `textmax.ts` uses the same list, with chapter 9 in it, instead of its own copy.
- [ ] A test compares the list with the story's chapter order, so a missing chapter fails. It fails without the fix.

## Notes / DO NOT

- Do not change `perf.ts` or `playthrough.ts`; their lists are complete. Do not update any baseline picture.
