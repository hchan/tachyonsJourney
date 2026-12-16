---
id: T-1381
title: Symlink-launch tests for art-job, gate-remote, gpu cli, glCount and playthrough
kind: code
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: [T-1380]
files: [tools/ci/art-job.test.ts, tools/ci/gate-remote.test.ts, tools/qa/suites/playthrough.test.ts]
---
## Goal
T-1380 moved these five tools to import.meta.main but its files list had no test files. Add a symlink-launch test (as in art-import.test.ts) where a harmless no-argument or usage run exists. gpu/cli.ts and glCount.ts have no test file; decide whether to add one. No GPU host details.
