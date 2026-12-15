---
id: T-1281
title: Doc test for exit codes the docs promise
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [tools/ci/exit-codes-doc.test.ts]
---
## Goal
Read-only over docs and scripts. Pin: land.ts exits 2 on a bad CI_MAX_REVERTS (docs/ci/OPTIMISTIC-CI.md); docs-planned.ts --root with no value exits 2; merge.ts exits 6 for a reverted id (DISPATCH.md) and 7 when it reverts its own merge (BRANCHING.md); push-master.ts exits 6 when a hook rejects the push (PUSHING.md); size-check.ts exits 1 over budget and 2 with no build (BUNDLE-SIZE.md). Resolve named constants if codes are not literals; drop a claim rather than make the test messy. Failing first: change one number in a temp copy of a doc and assert the checker reports it. Never run the scripts for real against the repo.
