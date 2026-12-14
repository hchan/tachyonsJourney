---
id: T-0378
title: "pc-lock: QA takes the shared GPU-lane lock, load ceiling 20, busy says which guard"
kind: code
status: done
chapter: none
size: S
model: sonnet
depends: []
files: [tools/gpu/pc-lock.ts, tools/ci/gpu-lock.test.ts, tools/qa/remote-chrome.test.ts, tickets/done/T-0378-gpu-lane-lock.md]
---
## Goal
Owner-approved (2026-12-01): remote QA stops taking tamingTheElements' `short.lock`/`full.lock` and takes one GPU-lane lock that our art jobs will also take (T-0379).
- Export `GPU_LANE_LOCK = '.tj-gpu-lane.lock'` (in the WSL home); `LOAD_CEILING = 20`; memory floor and quiet hours unchanged.
- Script: `exec 9>"$HOME/${GPU_LANE_LOCK}"; flock -w <waitS> 9 || exit 77` (new `EXIT_LANE_BUSY = 77`); remove every `tte-offload` reference.
- Before the load/memory `exit 75`, print one stdout line `TJ_BUSY <load> <memkB>`.
- `classifyLockExit(code, lines?)` keeps kind `PC_BUSY` and adds `guard: 'load'|'memory'|'lane'` and `detail` ("load 28 > 20", "memory 1000 kB < 3670016 kB", "GPU lane held by another job"). Parse `TJ_BUSY` with a strict digits-and-dots regex; anything else gives a generic detail (never echo PC text).
Don't name `.tj-gpu.lock` (preflight checks that file's absence).

## Acceptance
- [ ] Tests (fail first): no `tte-offload` in the script, `<= 20` present, flock shim sees `-w 600 9`; load 21.0 -> 75 with TJ_BUSY, 19.0 passes; flock failing -> 77; junk TJ_BUSY -> generic detail.
- [ ] `corepack pnpm gate` passes.
