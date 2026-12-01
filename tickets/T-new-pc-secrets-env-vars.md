---
id: T-new-pc-secrets-env-vars
title: pc-secrets scan checks TJ_GPU_DISTRO and drops the dead variable names
kind: code
status: draft
chapter: none
parent: T-0328
size: XS
model: sonnet
depends: []
files: [tools/ci/pc-secrets.ts, tools/ci/pc-secrets.test.ts]
---
`tools/ci/pc-secrets.ts:58` scans for the values of `TJ_GPU_HOST`, `TJ_GPU_KEY` and `TJ_JOBS_SUBMIT`. The last two are dropped (docs/art/GPU-TRANSPORT.md), and `TJ_GPU_DISTRO` is not scanned. Change the list to `TJ_GPU_HOST` and `TJ_GPU_DISTRO`, and update the test's clean env (pc-secrets.test.ts:32).

## Acceptance
- [ ] A test with a fake `TJ_GPU_DISTRO` value in a tracked file fails the scan (fails before the change).
- [ ] `corepack pnpm gate` passes.
