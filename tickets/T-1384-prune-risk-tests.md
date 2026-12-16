---
id: T-1384
title: prune and risk: CLI exit-1 test and clearer errors
kind: code
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: [T-1379, T-1376]
files: [tools/ci/prune.ts, tools/ci/prune.test.ts, tools/ci/risk.test.ts]
---
## Goal
Review of T-1376 and T-1379: add a command-line test where one removal fails (exit 1, failed: line); keep the branch name in the rev-list error; validate --main before the HEAD check so a bad ref is named; in risk.test.ts cleanEnv also set GIT_CONFIG_GLOBAL=/dev/null and GIT_CONFIG_NOSYSTEM=1.
