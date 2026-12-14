---
id: T-0353
title: "GPU PC: share the PC with tamingTheElements through its lane locks and host guards"
kind: code
status: done
chapter: none
parent: none
size: S
model: sonnet
depends: []
files: [tools/gpu/pc-lock.ts, tools/ci/gpu-lock.test.ts, tickets/done/T-0353-gpu-pc-lock.md]
---
## Goal
Context: `qa <suite> --remote` will run the QA browser inside WSL on the owner's RTX 4060 PC (see T-0355). Probed 2026-12-01: WSL distro Ubuntu has /usr/bin/google-chrome, /dev/dxg, libd3d12.so and Mesa 25.2 (d3d12 gallium driver), python 3.12. The PC's sshd sometimes resets new connections during kex ("kex_exchange_identification: read: Connection reset by peer", ssh exit 255). Never put a host, IP, user, key or token in the repo; use `<gpu-host-alias>`. Everything is tested on the Mac with fakes or MockTransport; nothing in a test connects anywhere. Tool tests must live directly in tools/ci/ or tools/qa/ (the only node --test globs).

Agreed 2026-12-01 with the tamingtheelements session (its existing mechanism, no change on its side). Before any browser run on the PC we must:
- take exclusive `flock` on BOTH `$HOME/tte-offload/locks/short.lock` and `$HOME/tte-offload/locks/full.lock` (fd-held: `exec 8>short; exec 9>full; flock -w 600 8 && flock -w 600 9`), held for the whole run and released when the shell exits;
- refuse to start between 23:00 and 07:00 PC local time (their nightly full suite);
- wait until `/proc/loadavg` 1-min load ≤ 10 and MemAvailable ≥ 3670016 kB (their floor for one worker: (2048+1536)*1024), bounded by the same 600 s;
- keep our Chrome profile and TMPDIR outside `$HOME/tte-offload/` (their cleanup pkills by profile path there). Use `$HOME/tj-qa/<run-id>`.

New pure module `tools/gpu/pc-lock.ts`:
- `lockedScript(inner: string, { waitS = 600, runId })` returns one bash script (for `buildWslCommand(['bash','-c', script])`) that does the quiet-hours check, the guard wait (a bounded loop with `sleep 5`, run on the PC, at most waitS), both flocks, then prints `TJ_LOCKED` and runs `inner`. Distinct exit codes: 75 PC busy (lock or guard timeout), 76 quiet hours.
- `classifyLockExit(code)` maps 75 to `PC_BUSY` and 76 to `QUIET_HOURS`, each with a fixed short message.
- `profileDir(runId)` returns `$HOME/tj-qa/<runId>`; it throws if runId has characters outside `[A-Za-z0-9._-]`.

## Acceptance
- [ ] Tests (fail first): the script flocks both lock files with `-w 600` before `TJ_LOCKED`; it has the 23-07 check, the load and memory guard and exits 75/76; no path under tte-offload except the two lock files; profileDir rejects `../x`; the classify messages are right.
- [ ] Run the generated script under local bash with a fake HOME (in ~/.scratch) and `inner='echo hi'` to prove it prints TJ_LOCKED then hi (skip the 23-07 check via an injectable hour for the test).
- [ ] `corepack pnpm gate` passes.
