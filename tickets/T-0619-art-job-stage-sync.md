---
id: T-0619
title: art-job - send stage scripts and use the venv python on the PC
kind: ci
status: ready
chapter: none
parent: T-0043
priority: high
size: S
model: sonnet
depends: [T-0117]
files: [tools/ci/art-job.ts, tools/ci/art-job.test.ts, tools/gpu/job.ts, tools/gpu/runner.ts, tools/ci/gpu-runner.test.ts]
---

## Goal

`tools/ci/art-job.ts` uploads only `job.json` and `in/`, then runs `python3 stages/<stage>.py --job job.json`. The stage scripts (T-0117, T-0118: `tools/gpu/stages/*.py`) never reach the PC, and plain `python3` is the system Python, not the art venv.

1. Upload `tools/gpu/stages/*.py` with each job (into the job folder's `stages/`), and record their sha256s in the job record.
2. Run them with `$HOME/tj-art/venv/bin/python -I` and set `HF_HOME=$HOME/tj-art/hf` so models load from the existing cache.
3. Keep the GPU-lane lock, the guards and quiet hours unchanged. Tests use the transport mock only; never touch the real PC; never write host details.

Do NOT run Prettier outside these files.

## Acceptance

- [ ] Test (fails first): a fake job uploads the stage scripts and the run command uses the venv python with `-I` and `HF_HOME`.
- [ ] `corepack pnpm gate` exits 0.
