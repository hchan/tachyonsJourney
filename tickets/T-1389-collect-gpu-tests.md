---
id: T-1389
title: Collect tools/gpu/*.test.ts in the test script
kind: code
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: [T-1385]
files: [package.json]
---
## Goal
`package.json` test runs `node --test` on tools/ci and tools/qa globs only, so the new
tools/gpu/cli.test.ts (T-1385) is never collected. Add `"tools/gpu/*.test.ts"` to the glob list.
Also note: tools/qa/probes/glCount.ts and suites/playthrough.ts have no usage exit, so they have no symlink-launch test.
