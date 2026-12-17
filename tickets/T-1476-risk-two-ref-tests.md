---
id: T-1476
title: risk.ts tests cover the two-ref diff and a single non-stdin argument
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
risk.ts (~l.40) takes two refs and prints full or cheap, but only the unknown-ref error is tested. Add the successful two-ref case for both outcomes, and a single argument that is not --stdin, which must exit 2.
Fails first: change args.length === 2 to === 3.
Tests only (the tools/ci source files are read-only). The tests use temp git repos under ~/.scratch and stub CI_*_CMD commands; they must never start Chrome, a real build or contact a GPU host. The builder first confirms by grep and reading that the case is untested, then runs the mutation and shows the new test go red.
