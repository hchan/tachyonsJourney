---
id: T-1341
title: Strengthen T-1336 and T-1337 tests
kind: test
chapter: none
status: ready
priority: normal
size: M
model: sonnet
depends: []
files: [tools/qa/run.ts, tools/qa/helpers.ts, tools/qa/helpers.test.ts, tools/ci/land.test.ts]
---
## Goal
Code review of T-1336 and T-1337.
1. Extract the run.ts exit-handler cleanup into a helper in helpers.ts (for example exitCleanup(stopVite, handles)) and test that a throwing stopper still lets every cleanup run. Also test the buildAndServeE2E failure path stopper.
2. helpers.test.ts waitForVite second-error test: use a real EventEmitter (with exitCode and signalCode), emit error twice, assert neither emit throws.
3. land.test.ts bad-link test: also run with CI_CHECK_CMD true and assert last-green is unchanged (the false run proves nothing for last-green).
4. Optional: build the Vite stopper once as quietStop(groupStop(vite)) instead of wrapping at each call site; run prettier on the helpers.test.ts import line.
