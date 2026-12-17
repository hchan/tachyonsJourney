---
id: T-1475
title: dispatch.ts tests cover not-on-master, no ticket id and command-line exits
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [tools/ci/dispatch.test.ts]
---
## Goal
dispatch.ts refusals with no test: not on master (~l.167), a ticket with no front-matter id (~l.137), no files given (exit 1 with usage, ~l.284) and a DispatchError becoming exit 1 without a stack trace (~l.296). Run dispatch.ts as a process for the exit codes. The shared repo fixture must end on master and clean.
Fails first: delete the not-on-master throw; change the DispatchError return to 0.
Tests only (the tools/ci source files are read-only). The tests use temp git repos under ~/.scratch and stub CI_*_CMD commands; they must never start Chrome, a real build or contact a GPU host. The builder first confirms by grep and reading that the case is untested, then runs the mutation and shows the new test go red.
