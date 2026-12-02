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
A saved `chapterId` that is a valid id but missing from the registry (a draft removed, a chapter renamed) used to restart the story at chapter 1 on Continue. Decision (main session, delegated by owner 2026-12-01): resume at step 0 of the first registry chapter not in `completedChapters`. If every chapter is complete, show the ending without saving it, so the fate choice stays open.
## Acceptance
- [ ] A new test fails first: a save with `chapterId: 'ch99-gone'` and `completedChapters` holding the first two registry ids, plus Continue, starts the third registry chapter at step 0, not `SceneKey.Ending`.
- [ ] A save with `ending` set still shows that ending. A save with all chapters complete still reaches the ending. `corepack pnpm gate` exits 0.
## Notes / DO NOT
`Director.ts` is a shared file; this is the only ticket on it. Do not change the save schema or `src/core/save.ts`.
