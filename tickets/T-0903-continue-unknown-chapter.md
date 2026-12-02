---
id: T-0903
title: Continue with an unknown saved chapter resumes at the first unfinished chapter
kind: bug
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/Director.ts, src/game/Director.test.ts]
---
## Goal
`Director.ts` (~345-348) sends any saved `chapterId` that is not in the registry straight to the ending. That can happen after a chapter id is renamed or a draft is removed, and a child pressing Continue would skip the rest of the story. Decision (main session, delegated by owner 2026-12-01): resume at step 0 of the first registry chapter not in `completedChapters`. If every chapter is complete, go to the ending as now.
## Acceptance
- [ ] A new test fails first: a save with `chapterId: 'ch99-gone'` and `completedChapters` holding the first two registry ids, plus Continue, starts the third registry chapter at step 0, not `SceneKey.Ending`.
- [ ] A save with `ending` set still shows that ending. A save with all chapters complete still reaches the ending. `corepack pnpm gate` exits 0.
## Notes / DO NOT
`Director.ts` is a shared file; this is the only ticket on it. Do not change the save schema or `src/core/save.ts`.
