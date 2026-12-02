---
id: T-0774
title: Panel a11y contract covers PauseMenu, ConfirmDialog and EndingChoicePanel
kind: task
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/ui/panels.a11y.contract.test.ts, docs/ACCESSIBILITY.md]
---
## Goal
The contract checks Settings, ChapterSelect, TagQuiz, Explore, BonusGames, WordBook, Discoveries, FactBook, CosmicCalendar, Credits and RecapQuiz, but not these three modal panels. Add each one as a contract entry.
## Acceptance
- [ ] Each of the three runs the contract (fails first: the new test names fail if those entries are missing).
- [ ] A panel that fails goes into `KNOWN_GAPS` with its violation, plus one `T-new` bug for it. Panel code is not changed.
- [ ] ACCESSIBILITY.md's panel table names all three. `corepack pnpm gate` exits 0.
## Notes / DO NOT
- If one of them is not a modal dialog, leave it out and say why in the test comment.
