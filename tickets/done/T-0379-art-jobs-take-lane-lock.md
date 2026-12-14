---
id: T-0379
title: "Art jobs take the shared GPU-lane lock"
kind: code
status: done
chapter: none
size: S
model: sonnet
depends: [T-0378]
files: [tools/gpu/runner.ts, tools/ci/gpu-runner.test.ts, tickets/done/T-0379-art-jobs-take-lane-lock.md]
---
## Goal
In `tools/gpu/runner.ts` `start()`, wrap every art job in a blocking `flock` on `GPU_LANE_LOCK` (imported from `pc-lock.ts`), after the per-job `flock tj-art/<id>/lock` and before `sh -c`, so a QA session and an art job never use the 4060 at once. No timeout: QA holds the lane for at most 1800 s. Update the header comment.

## Acceptance
- [ ] A test asserts the pueue argv contains `flock tj-art/<id>/lock flock .tj-gpu-lane.lock sh -c`; existing runner tests pass.
- [ ] `corepack pnpm gate` passes.
