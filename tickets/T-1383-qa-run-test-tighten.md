---
id: T-1383
title: qa run tests: avoid real builds, fix --x=y message, scratch dir
kind: code
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: [T-1378]
files: [tools/qa/run.ts, tools/qa/run.test.ts]
---
## Goal
Review of T-1378: (1) add --local --dist no-such-dir to the new bad-flag tests so old code exits 2 at once instead of building or reaching the GPU PC; (2) limit the --x=y rejection to value flags, with a separate message for on-off flags like --update=true; (3) fix indentation at run.test.ts:120; (4) create the symlink temp dirs under ~/.scratch/, not ~/.scratch-link-*.
