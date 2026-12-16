---
id: T-1453
title: Unit tests for the context-loss QA suite
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [tools/qa/suites/context-loss.ts, tools/qa/suites/context-loss.test.ts]
---
## Goal
`contextLoss(cdp, url)` (context-loss.ts:39) is the only suite in run.ts with no unit test. Drive it with a fake CDP like smoke.test.ts and perf.test.ts do (no Chrome, no GPU host). Cases: a clean run returns []; the canvas still visible after loseContext is reported; memory not returning to the first reading is reported. Only add small exports to context-loss.ts if the test needs them; no behaviour change.
Fails first: the test file fails (missing import/exports), then passes; mutating the "memory back" comparison turns it red.
