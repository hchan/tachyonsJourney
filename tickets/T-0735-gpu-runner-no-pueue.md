---
id: T-0735
title: GPU runner - start jobs without pueue when the PC has none
kind: fix
status: ready
chapter: none
parent: T-0043
priority: high
size: S
model: sonnet
depends: []
files: [tools/gpu/runner.ts, tools/ci/gpu-runner.test.ts, docs/art/GPU-TRANSPORT.md, docs/art/GPU-ART.md]
---
## Goal
The first real art run (T-0634, 2026-12-01) stopped with exit 2, "the GPU lane refused the job". The cause: `pueue: command not found` (exit 127) on the PC. `start()` in `tools/gpu/runner.ts` always queues with `pueue add --group gpu`. Installing new tools on the PC is outside the allowed list, so the runner must work without pueue.

1. In `start()`, check first with `command -v pueue`. If pueue is present, keep the current path. If it is missing, start the same `flock -o <dir>/lock sh -c 'exec flock -o "$GPU_LANE_LOCK" sh -c "$0"' <script>` command detached: `nohup setsid ... > <dir>/run.log 2>&1 < /dev/null &`, so it survives the ssh session ending. Return true when the launch exec exits 0.
2. Log one line saying which path ran ("lane: pueue" or "lane: direct (no pueue)"). The GPU-lane flock still serialises jobs, and `waitForExit` is unchanged.
3. Update docs/art/GPU-TRANSPORT.md (start step) and GPU-ART.md (the pueue mentions) to describe both paths.

Tests use the fake transport only. Never run anything on the PC. Never write the host, IP, user, key or alias anywhere.
## Acceptance
- [ ] Test (fail first): a fake transport where `command -v pueue` exits 1 gets a detached `nohup setsid flock ...` exec, not `pueue add`, and `start` returns true.
- [ ] Test: with pueue present, the existing `pueue add` argv is unchanged.
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
No dependency changes. No Prettier outside these files.
