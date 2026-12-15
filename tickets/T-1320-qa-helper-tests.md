---
id: T-1320
title: Direct tests for QA check helpers
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [tools/qa/resolutions.test.ts, tools/qa/suites/textmax.test.ts]
---
## Goal
bufferRange, checkViewport, checkBuffer and seedMax have no tests. Cases: tolerance of 2 px (one at each edge), the 2560x1440 budget, a viewport overflow, the shape of the seed expression. If a helper is not exported, export it without changing behaviour.
