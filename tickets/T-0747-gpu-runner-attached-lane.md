---
id: T-0747
title: GPU runner - run the job attached when the PC has no pueue (detached start dies)
kind: fix
status: ready
chapter: none
parent: T-0043
priority: high
size: S
model: sonnet
depends: [T-0735]
files: [tools/gpu/runner.ts, tools/ci/gpu-runner.test.ts, docs/art/GPU-TRANSPORT.md, docs/art/GPU-ART.md]
---
## Goal
T-0735's direct lane (`nohup setsid flock ... &`) starts the job, but the process is killed as soon as the ssh/WSL session closes. In the T-0634 run 2 (2026-12-01 19:31) the job folder had no `exit` file, no `out/`, no `lock` and an empty `run.log`. The Windows ssh session most likely kills its child processes when it ends.

Replace the detached no-pueue path with an **attached** path:
1. When `command -v pueue` fails, run the same `flock -o <dir>/lock sh -c 'exec flock -o "$GPU_LANE_LOCK" sh -c "$0"' <script>` in the foreground over one `transport.exec`. Give it a timeout equal to the run limit plus `LANE_MAX_HOLD_S`, and tee its output to `<dir>/run.log`. The script still writes `<dir>/exit`, so `waitForExit` and the pull work unchanged.
2. Log `lane: attached (no pueue)`. Remove the `nohup setsid` path.
3. If the attached exec itself fails (exit 255 or a timeout) and there is no `exit` file, report the run as failed with that reason. Never retry the job automatically.
4. Update GPU-TRANSPORT.md and GPU-ART.md. Explain that the attached lane needs the laptop to stay awake and connected for the whole job.

Tests use the fake transport only. Never run anything on the PC. Never write the host, IP, user, key or alias anywhere.
## Acceptance
- [ ] Test (fails first): when pueue is missing, `start` makes one foreground exec with no `nohup` or `setsid` and a timeout of at least the run limit, and logs `lane: attached`.
- [ ] Test: when that exec exits 255 and there is no exit file, the run reports failure without a retry.
- [ ] Test: when pueue is present, the `pueue add` argv is unchanged.
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
No dependency changes. No Prettier outside these files.
