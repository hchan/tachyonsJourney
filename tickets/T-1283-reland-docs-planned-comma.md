---
id: T-1283
title: Re-land T-1282 (docs-planned catches the comma form) with the env cleared in its spawn test
kind: code
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [tools/ci/docs-planned.ts, tools/ci/docs-planned.test.ts]
---
## Goal
T-1282 was reverted by ci:land (585f83b7): its new spawn test passed in the builder gate but failed under ci:land, because land sets CI_SKIP_DOCS_PLANNED=1 and the child script then exits 0. Branch fresh from master, bring over only the two files with git checkout 3eb3bce8 -- tools/ci/docs-planned.ts tools/ci/docs-planned.test.ts (never merge master into the old branch, never revert the revert), then in the new spawn test pass env: a copy of process.env with CI_SKIP_DOCS_PLANNED deleted (as the tests near lines 92 and 134 do). Acceptance: the tests pass with CI_SKIP_DOCS_PLANNED=1 set in the shell AND unset, so run the docs-planned test both ways before the gate.
