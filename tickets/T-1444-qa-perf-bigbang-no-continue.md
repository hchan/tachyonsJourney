---
id: T-1444
title: QA perf reaches the Big Bang set-piece without a Continue button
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
`qa perf --local` fails: "no frame-time sample at setpiece-bigbang: could not reach it from Title", and the wormhole sample then fails too. Cause: the suite seeds ch01 at stepIndex 0 with no completed chapters, and `hasProgress` (src/core/save.ts) treats that as a fresh start, so the Title shows no Continue button and `clickEl(cdp, CONTINUE_RE)` finds nothing. Make the suite reach each set-piece in a way that works: for a seed with no progress, clear the save and click the new-game button instead (find its label in TitleScene.ts and helpers.ts; add a shared regex constant if one is missing), otherwise Continue. Do not change game code. Check the wormhole failure is only a knock-on; if it still fails alone, stop and report.
Fails first (perf.test.ts, node --test, no real Chrome): a pure helper or source-scan test asserting the bigbang path does not depend on a Continue button.
