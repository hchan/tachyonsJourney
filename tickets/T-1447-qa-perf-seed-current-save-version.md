---
id: T-1447
title: QA perf seeds a current-version save so ch12 resumes at the wormhole
kind: code
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [tools/qa/suites/perf.ts, tools/qa/perf.test.ts]
---
## Goal
`seedExpr` in perf.ts writes `version: 1`. `migrate` in src/core/save.ts resets an unfinished v1 ch12 save to stepIndex 0 (the fate choice), so the setpiece-wormhole scene never becomes active in `qa perf --local` (bigbang works since T-1446). Seed the current save version (use the value of SAVE_VERSION in src/core/save.ts; the QA tools may not import src/core, so hard-code it and add a test that reads save.ts as text and fails if the constants differ), with `endingsFound: []`. Do NOT run `qa`; the main session verifies.
Fails first: the new test asserts the seeded version equals SAVE_VERSION.
