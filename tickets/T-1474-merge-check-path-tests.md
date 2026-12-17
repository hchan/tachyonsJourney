---
id: T-1474
title: merge.ts tests cover last-green skip, a killed baseline and gate routing
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [tools/ci/ci.test.ts]
---
## Goal
Three untested branches in merge.ts. (1) knownGreen (~l.319): ci.test.ts:118 uses a baseline that passes anyway, so it survives knownGreen = false; use a check that always fails with last-green equal to the base, expect exit 7 and no frozen file. (2) a baseline check killed by a signal (~l.338): check command '[ -e b.txt ] && exit 1; kill -9 $$', expect exit 10. (3) gate versus check choice (~l.301): change tools/ci/x.ts with gate false and check true and expect red.
Fails first: set knownGreen = false; delete the signal branch; replace the routing with CHECK.
Tests only (the tools/ci source files are read-only). The tests use temp git repos under ~/.scratch and stub CI_*_CMD commands; they must never start Chrome, a real build or contact a GPU host. The builder first confirms by grep and reading that the case is untested, then runs the mutation and shows the new test go red.
