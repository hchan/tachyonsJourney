---
id: T-0491
title: Art job spec builder on tools/gpu/job.ts (re-scope of T-0116)
kind: ci
status: ready
chapter: none
parent: T-0043
priority: low
size: S
model: sonnet
depends: []
files: [tools/ci/art-job.ts, tools/ci/art-job.test.ts, docs/art/GPU-ART.md]
---
## Goal
T-0116 is blocked on a spec format from T-0110, but `JobSpec`, `validateSpec` and `jobId` already exist in `tools/gpu/job.ts`. Build `buildJob({stage, inputs, prompt?, seeds?, models})` on top of them. Stages are concept, cutout, mesh, cleanup and sprites. Pin model revisions and seeds, take sha256 of every input, and refuse denied models. Add a CLI with `--dry-run`. Tests run only against `transport-mock.ts`. Document the tool in GPU-ART.md.
## Acceptance
- [ ] An unknown stage exits 2, and a denied model throws.
- [ ] With fake `TJ_GPU_*` values set, they appear in neither the spec nor stdout/stderr.
- [ ] No host, IP, user or key is anywhere in the diff. `corepack pnpm gate` exits 0.
## Notes / DO NOT
The main session drops T-0116 when this is ready.
