---
id: T-0923
title: docs-planned warns on a ticket id that does not exist
kind: ci
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [tools/ci/docs-planned.ts, tools/ci/docs-planned.test.ts]
---
## Goal
A `(planned)` doc line that cites a missing ticket id passes silently today. Print a warning naming the file, line and id. The exit code stays the same.
## Acceptance
- [ ] Fails first: a fixture doc line `(planned) T-9999` with no ticket file prints `docs-planned: warn:` and `T-9999`, and exits 0.
- [ ] `corepack pnpm gate` exits 0.
