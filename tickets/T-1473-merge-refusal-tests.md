---
id: T-1473
title: merge.ts tests cover not-on-master, dirty tree and bad --ticket refusals
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [tools/ci/merge-ticket.test.ts]
---
## Goal
merge.ts refuses with exit 2, nothing merged and the lock released, when --ticket has no value or a bad id (~l.188), when HEAD is not master (~l.195) and when the tree is dirty (~l.199). None is tested.
Fails first: delete the --ticket check at ~l.188-191; then 'merge.ts t7 --ticket' merges and exits 0.
Tests only (the tools/ci source files are read-only). The tests use temp git repos under ~/.scratch and stub CI_*_CMD commands; they must never start Chrome, a real build or contact a GPU host. The builder first confirms by grep and reading that the case is untested, then runs the mutation and shows the new test go red.
