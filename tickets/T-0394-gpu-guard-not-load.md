---
id: T-0394
title: PC guard checks the GPU, not CPU load (owner 2026-12-01)
kind: ci
status: ready
chapter: none
size: M
model: sonnet
depends: []
files:
  - tools/gpu/pc-lock.ts
  - tools/ci/gpu-lock.test.ts
  - tools/gpu/runner.ts
  - tools/ci/gpu-runner.test.ts
  - tools/qa/remote-chrome.ts
  - tools/qa/remote-chrome.test.ts
  - tools/qa/remote.ts
  - docs/art/GPU-TRANSPORT.md
  - docs/TESTING.md
---

## Goal

Owner decision (2026-12-01): "you SHOULD use the GPU lane". Another project's CPU work keeps the PC at load 54-62 on 12 cores while the GPU sits at 0 %, so the `load <= 20` guard (`LOAD_CEILING` in `tools/gpu/pc-lock.ts`) blocks every QA and art run for no GPU reason.

- Drop CPU load as a gate. Keep printing it (e.g. in `TJ_BUSY`/report detail) as information only.
- Add a GPU guard in the same wait loop: run `nvidia-smi --query-gpu=utilization.gpu,memory.used,memory.total --format=csv,noheader,nounits` (try `nvidia-smi`, then `/usr/lib/wsl/lib/nvidia-smi`). Pass when utilization <= 30 and free VRAM (total - used) >= 2048 MiB. Export these as named constants. Busy detail reads like `gpu 85% > 30%` or `vram free 900 MiB < 2048 MiB`; the guard name becomes `'gpu'` instead of `'load'`.
- If no nvidia-smi is found, fall back to the old load check with `LOAD_CEILING` (and say so in the detail), so a machine without the tool is never run blind.
- Keep unchanged: the GPU-lane lock (`$HOME/.tj-gpu-lane.lock`, `flock`), `LANE_MAX_HOLD_S`, the memory floor, quiet hours 23:00-07:00, exit codes.
- Tests: use the existing `/proc` fixture hook and add a fixture hook for the nvidia-smi output (a test-only path or env var); no test touches the real PC.
- Docs: update GPU-TRANSPORT.md and TESTING.md to describe the guard as it now is. Never write the PC's host, IP or user; use `<gpu-host-alias>`.

Do NOT run Prettier on files outside this list.

## Acceptance

- New tests fail before the change: high load with an idle GPU passes; a busy GPU (util 85) is refused with guard `gpu`; no nvidia-smi falls back to the load check.
- `corepack pnpm gate` exits 0.
