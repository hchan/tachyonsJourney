---
id: T-1912
title: Update the title suite's description from "five short windows"
kind: docs
status: ready
chapter: none
parent: none
priority: low
size: S
model: haiku
depends: []
files: [docs/PLAYTEST.md, docs/TESTING.md, tools/qa/run.ts]
---
## Goal
Found while building T-1871. The `title` QA suite now loads eleven windows (`TITLE_SIZES` in `tools/qa/suites/title.ts`), tall narrow ones and one-column ones among them, and fails if the screen scrolls at normal text. `docs/PLAYTEST.md`, `docs/TESTING.md` and the usage text in `tools/qa/run.ts` still say "five short windows".

## Acceptance
- [ ] `git grep "five short windows" -- docs tools` finds nothing.
- [ ] The three descriptions say that the screen must not scroll at normal text.
- [ ] The `suites/title.ts` row in the file table of `docs/PLAYTEST.md` has its third cell, `suites/title.test.ts`, and its "in short windows" matches the suite.

## Notes / DO NOT
- The switch itself is described in `docs/UI-SCALE.md` ("Title layout on short screens").
