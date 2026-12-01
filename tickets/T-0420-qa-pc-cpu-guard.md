---
id: T-0420
title: QA PC guard for CPU load, and a fast page probe
kind: ci
status: ready
chapter: none
size: S
model: sonnet
depends: []
files: [tools/qa/remote.ts, tools/qa/remote.test.ts, tools/qa/cdp.ts, tools/qa/cdp.test.ts, docs/TESTING.md, tools/gpu/pc-lock.ts, tools/qa/remote-chrome.ts, tools/ci/gpu-lock.test.ts, tools/ci/gpu-preflight.test.ts]
---

## Goal

After WSL restarts on the GPU PC, other projects' job lanes push its load up for some minutes. Our headless Chrome then starts, but its page target does not answer `Runtime.evaluate`, and the run waits the full 30 s before it fails. We already guard memory and GPU, but not CPU.

1. `tools/qa/remote.ts`: before claiming the PC, read the WSL 1-minute load and the core count (`/proc/loadavg`, `nproc`). If the load is above 0.75 × cores, fall back with `PC_BUSY` and give the reason ("cpu load N of M cores"). Do this in the same remote call as the existing guards.
2. `tools/qa/cdp.ts`: after connecting to the page, probe it with `Runtime.evaluate("1")` and a 5 s timeout. If the probe fails, retry once. If the retry also fails, raise a typed error so the runner falls back to the laptop with `CHROME_FAILED`.
3. Tests: the load parsing and the threshold, and the probe's retry and failure, using fakes. No real ssh and no real Chrome.
4. `docs/TESTING.md`: one line next to the other PC guards.

Never write the PC's host, IP, user, key or tokens; run `node tools/ci/pc-secrets.ts`. Do NOT run Prettier outside these files.

## Acceptance

- New tests fail first, then pass. `corepack pnpm gate` exits 0.
