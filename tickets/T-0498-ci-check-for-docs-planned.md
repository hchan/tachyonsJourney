---
id: T-0498
title: CI check for docs that call done work "(planned)"
kind: ci
status: ready
chapter: none
parent: none
priority: low
size: S
model: sonnet
depends: [T-0488]
files: [tools/ci/docs-planned.ts, tools/ci/docs-planned.test.ts]
---
## Goal
Scan `docs/**/*.md` for lines that contain `(planned)` together with a `T-NNNN` id. If that ticket's status is `done`, report the file:line. This is pure and read-only, and `node --test` picks it up.
## Acceptance
- [ ] A fixture with a done ticket and a stale `(planned)` line fails; a draft ticket passes.
- [ ] It runs clean on master after T-0488. `corepack pnpm gate` exits 0.
