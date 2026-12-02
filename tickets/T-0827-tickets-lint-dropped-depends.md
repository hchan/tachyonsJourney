---
id: T-0827
title: tickets:lint flags depends on dropped tickets
kind: ci
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [tools/ci/tickets.ts, tools/ci/tickets.test.ts]
---
## Goal
T-0174 depends on T-0173, which was dropped, and lint is silent. Report `depends on dropped T-NNNN` for any ticket that is not done or dropped.
## Acceptance
- [ ] A tickets.test.ts case fails first, then passes.
- [ ] `corepack pnpm gate` exits 0.
