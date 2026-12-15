---
id: T-1103
title: QA: fix stale e2e comment in run.ts and prettier perf-doc test
kind: task
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [tools/qa/run.ts, tools/qa/perf-doc.test.ts]
---
## Goal
The comment near line 165 names only play and context-loss but VITE_E2E also builds for matrix and perf: reword to list all four. Run prettier --write on perf-doc.test.ts. Acceptance: prettier --check passes on both files; gate green.
