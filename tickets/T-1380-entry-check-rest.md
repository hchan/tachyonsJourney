---
id: T-1380
title: Symlink-safe entry check in remaining tools
kind: code
chapter: none
status: ready
priority: low
size: M
model: sonnet
depends: [T-1377]
files: [tools/ci/art-job.ts, tools/ci/gate-remote.ts, tools/gpu/cli.ts, tools/qa/probes/glCount.ts, tools/qa/suites/playthrough.ts]
---
## Goal
Switch the pathToFileURL/resolve(process.argv[1]) entry checks to import.meta.main, as T-1371, T-1374 and T-1375 did. Add a symlink-launch test where a script has a test file and it fits, else report a T-new-*. No GPU host details anywhere.
