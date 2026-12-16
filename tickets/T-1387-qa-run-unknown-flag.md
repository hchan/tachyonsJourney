---
id: T-1387
title: qa run: unknown --x=y says unknown flag
kind: code
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: [T-1383]
files: [tools/qa/run.ts, tools/qa/run.test.ts]
---
## Goal
Review of T-1383: any non-value --x=y gets the on-off message, so --bogus=1 reads as if --bogus exists. Use the on-off message only for known on-off flags and say unknown flag otherwise. Add a test for each; no real builds or Chrome.
