---
id: T-0836
title: Fix stale "(planned)" lines in the art docs
kind: docs
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [docs/art/GPU-TRANSPORT.md, docs/art/ASSET-PIPELINE.md]
---
## Goal
The docs describe only what exists.
## Acceptance
- [ ] Before: `grep -n "T-0116" docs/art/*.md` finds a `(planned)` line (GPU-TRANSPORT.md ~206); afterwards none. GPU-TRANSPORT section 10 points to `tools/ci/art-job.ts` (T-0491).
- [ ] ASSET-PIPELINE line 4 and section 7 say the stage scripts exist in `tools/gpu/stages/` but have not run on the PC. `(planned)` stays only on steps that really have not run.
- [ ] `corepack pnpm gate` exits 0 (docs:planned included).
## Notes / DO NOT
- Check every path with `ls`. Never write the PC's host, IP, user or alias; use `<gpu-host-alias>`. Run `node tools/ci/pc-secrets.ts`.
