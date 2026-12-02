---
id: T-0886
title: textmax QA suite covers Bonus games, Explore, Chapter select and Fact book
kind: task
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: [T-0863]
files: [tools/qa/suites/textmax.ts, tools/qa/suites/textmax.test.ts]
---
## Goal
`PANELS` in `textmax.ts` checks only Pause, Settings and EndingChoice at 200 % text. Add the Title-screen dialogs players open most.
## Acceptance
- [ ] A `node --test` case fails first: `PANELS` names include BonusGames, Explore, ChapterSelect and FactBook, each with a unique selector.
- [ ] Running `corepack pnpm qa textmax --local` in our own headless Chrome reports each panel as fitting or scrolling to its buttons. Panels that fail are listed as `T-new-*` follow-ups (do not fix them here).
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
Headless Chrome only; kill only PIDs you started.
