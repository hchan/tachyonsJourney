---
id: T-0169
title: Import one approved GLB from scratch
kind: ci
status: ready
chapter: none
parent: T-0043
size: S
model: sonnet
depends: [T-0165, T-0166, T-0168, T-0114]
files: [tools/ci/art-import.ts, tools/ci/art-import.test.ts]
---
## Goal
Copies the file in, then validate, provenance, appendRow and manifest rewrite. Writes the real LICENSES.md only when run by hand, never in tests. T-0119 remains the only ticket that holds public/assets/LICENSES.md.

## Acceptance
- [ ] Tests on temp dirs only.
- [ ] Tests fail with the module removed. corepack pnpm gate green.

## Audit note (2026-12-01)
All depends (T-0165, T-0166, T-0168, T-0114) are done.
