---
id: T-0838
title: Run glb-budget over public/assets/models in gate
kind: ci
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: [T-0836]
files: [package.json, tools/ci/glb-budget.ts, tools/ci/glb-budget.test.ts]
---
## Goal
Every GLB that lands stays within the model budget: 1.5 MiB per chapter, 6 MiB total (main session's call, 2026-12-01, under the owner's delegation).
## Acceptance
- [ ] A test fails first: if the default folder is missing, the CLI exits 0 and prints "no models". `public/assets/models` does not exist today.
- [ ] `gate` runs `node tools/ci/glb-budget.ts`. `corepack pnpm gate` is green.
## Notes / DO NOT
- Shared file `package.json`: scripts only, no dependency changes. Nothing else is editing it now. Do not edit the art docs (T-0836 owns them).
