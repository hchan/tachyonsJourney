---
id: T-1855
title: A QA suite checks the title screen in short windows
kind: test
status: ready
chapter: none
parent: none
priority: normal
size: M
model: sonnet
depends: [T-1846, T-1847]
files: [tools/qa/suites/title.ts, tools/qa/suites/title.test.ts, tools/qa/run.ts, docs/UI-SCALE.md, docs/TESTING.md, docs/PLAYTEST.md]
---
## Goal
The title screen lays its buttons out differently in windows under 700px tall (T-1840), and no QA suite looks at it there: the shortest window tested is 720px. Add a `title` suite that does.

## Acceptance
- [ ] `corepack pnpm qa title --local` runs with a finished save at 1280x700, 1280x699, 960x540, 900x506 and 640x360, at normal and largest text.
- [ ] After scrolling to it, the heading and every button is whole, and every button is at least 44px and can be hit at its centre and near its edges.
- [ ] Every state saves a screenshot, and the builder has looked at them.
- [ ] Unit tests cover a cut-off button, a covered button and a button that only needs scrolling (which passes).
- [ ] The suite is green, with a `T-new-*` ticket for any real fault. Both docs name it. Gate green.

## Notes / DO NOT
- DO NOT add these sizes to the matrix suite: its rule rejects buttons that need scrolling.
- DO NOT edit anything under `src/`.
