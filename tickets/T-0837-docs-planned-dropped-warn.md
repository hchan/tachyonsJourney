---
id: T-0837
title: docs-planned warns on "(planned)" next to a dropped ticket
kind: ci
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: [T-0836]
files: [tools/ci/docs-planned.ts, tools/ci/docs-planned.test.ts, docs/TESTING.md]
---
## Goal
A doc line that points at a dropped ticket (like T-0116 did) should be caught.
## Acceptance
- [ ] A new test fails first: a fixture line `(planned) T-0001` where T-0001 is `dropped` is reported as a warning (`docs-planned: warn: ... dropped`). The exit code is unchanged, so `gate` does not go red.
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
- Keep the `findStalePlanned` signature; add a separate dropped list.
