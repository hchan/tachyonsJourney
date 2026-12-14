---
id: T-0362
title: "GPU tunnel: close lets the remote side see end of input; forward failures are noticed"
kind: code
status: done
chapter: none
parent: T-0354
size: S
model: sonnet
depends: []
files: [tools/gpu/tunnel.ts, tools/ci/gpu-tunnel.test.ts, tickets/done/T-0362-tunnel-graceful-close.md]
---
## Goal
From the code review of T-0354:
1. `close()` (tunnel.ts:~103-104) ends stdin and sends SIGTERM in the same tick, so ssh probably exits before the end of input reaches the PC, and the PC-side cleanup never runs its intended path. Make `close()` return a Promise: end stdin, wait up to `graceMs` (default 10000) for the child to exit, then SIGTERM, then after another 2 s SIGKILL. It still kills only its own child. Keep a synchronous `closeNow()` for exit handlers.
2. A forwards-only session (`-N`) counts as ready as soon as ssh spawns (~line 90), so a later forward failure goes unnoticed. Expose `exited: Promise<{ code, reason }>` (or an `onExit` callback) so callers can stop when a forward session dies. Optionally add a short settle window (`readyAfterMs`, default 500) before forwards-only readiness, rejecting if the child exits within it.

Callers in tools/qa/remote-chrome.ts use `close()` synchronously today. Keep that working: a Promise they don't await is fine. T-0361 changes that file in parallel, so do not edit it.

## Acceptance
- [ ] Tests (fail first) with a fake child:
  - close ends stdin first and sends no signal when the child exits within graceMs;
  - a child that ignores end of input gets SIGTERM after graceMs, then SIGKILL;
  - closeNow signals at once;
  - an exit within the settle window rejects ready;
  - `exited` resolves on a later exit.
- [ ] `node tools/ci/pc-secrets.ts` is clean, and `corepack pnpm gate` passes.
