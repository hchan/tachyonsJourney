---
id: T-0163
title: Job spec and resumable push, run, pull
kind: ci
status: draft
chapter: none
parent: T-0043
size: M
model: sonnet
depends: [T-0161, T-0162]
files: [tools/gpu/job.ts, tools/gpu/runner.ts, tools/gpu/cli.ts, tools/ci/gpu-runner.test.ts]
---
## Goal
JobSpec with deny-list; jobId = stage + 12 hex of sha256 of the canonical spec, so a rerun resumes. State in ~/.scratch/tj-art/<id>/state.json (pushed, started, exited, pulled). Run detached under flock with an exit file polled by Node timers (no shell sleep loop); pull verifies sha256 and refuses paths escaping the destination. Per-phase timeouts. If direct SSH is approved this replaces T-0116's spec; otherwise shrink to a JobServerTransport.

## Acceptance
- [ ] Mock tests: full run; crash after push resumes without re-upload; hash mismatch re-pulls; timeout gives 124; ../ path refused.
- [ ] Tests fail with the module removed. corepack pnpm gate green.
