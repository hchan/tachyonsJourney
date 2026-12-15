---
id: T-1234
title: tools/ci/risk.ts command-line entry point
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [tools/ci/risk.test.ts]
---
## Goal
--stdin with a risky path prints full and exits 0; ordinary paths print cheap; no arguments exit 2 with usage. Fails first: removing the --stdin branch fails the test.
Tests only; if a test goes red because of a code bug, stop and report, file no code fix. Do not edit the scene harness or any scene code.
