---
id: T-1335
title: TESTING doc: QA test layout and smoke details
kind: docs
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [docs/TESTING.md]
---
## Goal
The layout table (~line 21) lists only playthrough.test.ts and textmax.test.ts; add smoke.test.ts. The smoke sentence (~line 96) should mention the privacy.html fetch timeout and exact-origin match (port 41730 no longer passes as 4173). Match tools/qa/suites/smoke.ts. Run docs-reviewer.
