---
id: T-0328
title: Drop TJ_GPU_KEY and TJ_JOBS_SUBMIT from T-0115 and T-0116
kind: docs
status: done
chapter: none
parent: T-0043
size: S
model: sonnet
depends: []
files: [tickets/done/T-0115-pc-secrets-scan.md, tickets/done/T-0116-art-job-client.md]
---
## Goal
T-0115 and T-0116 still name the dropped variables `TJ_GPU_KEY` and `TJ_JOBS_SUBMIT`. The config is now an ssh alias, a WSL distro and a mode (`TJ_GPU_HOST`, `TJ_GPU_DISTRO`, `TJ_GPU_MODE`, or the gitignored `local.json` file in `tools/gpu`). Reword both tickets to match `docs/art/GPU-TRANSPORT.md`, and mark T-0116 superseded or rewrite it on the `run` and `drain` verbs if that fits.

## Acceptance
- [ ] Neither ticket names `TJ_GPU_KEY` or `TJ_JOBS_SUBMIT`.
- [ ] No real host, IP, user or key; placeholders only.
- [ ] `corepack pnpm gate` passes.
