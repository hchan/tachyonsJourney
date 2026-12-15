---
id: T-1233
title: tools/ci/check.ts risky-diff and error paths
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [tools/ci/check.test.ts]
---
## Goal
Diff touching package.json runs CI_GATE_CMD and not CI_CHECK_CMD (marker files); a missing base exits 2. Copy the temp-git-repo setup of ci.test.ts rather than importing it. Runs under node --test.
Tests only; if a test goes red because of a code bug, stop and report, file no code fix. Do not edit the scene harness or any scene code.
