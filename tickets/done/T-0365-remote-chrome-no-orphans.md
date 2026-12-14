---
id: T-0365
title: "QA remote launcher: no orphaned Chrome on the PC or ssh forward on the laptop"
kind: code
status: done
chapter: none
parent: T-0363
size: M
model: sonnet
depends: [T-0363]
files: [tools/qa/remote-chrome.ts, tools/qa/remote-chrome.test.ts, tickets/done/T-0365-remote-chrome-no-orphans.md]
---
## Goal
Code review of 5a8c561..2bdfba5 found these.
1. **Blocker:** `remoteScript` (the outer script, ~142) has no signal traps. If the laptop drops (Ctrl-C, or a timeout during the lock wait), the PC later gets the locks and starts Chrome and python. The next `echo` hits a closed pipe, SIGPIPE kills the shell, the EXIT trap never runs, and the setsid'd Chrome and server live on for good. Fix: `trap 'exit 141' PIPE` and `trap 'exit 143' TERM HUP INT` at the top of the outer script, and the same in the inner script if it lacks them. Then every death path runs the cleanup.
2. **Blocker:** `close()` (~290-298) drops the `TunnelSession.close()` promises, so `run.ts` exits before the forward session's SIGTERM fires, which orphans `ssh -N` on the laptop. Fix:
   - `close()` awaits both sessions' `close()`;
   - `cleanup` (the sync exit-handler path) calls `closeNow()` on both;
   - `OpenSessionFn` returns `TunnelSession` (from tools/gpu/tunnel.ts).
3. **Deadline:** `defaultTimeoutMs` (~81) leaves out the server probe loop (up to about 110 s) and the tar step. Add them.
4. **Port check:** after the http probe succeeds, re-check that `$HP` is alive. If it isn't, someone else owns port 18080, so fail with CHROME_FAILED.
5. **Kill safety:** don't group-kill a pid that bash has already reaped (track the reap, e.g. after `wait`), so a reused pid is never signalled.

## Acceptance
- [ ] Tests (fail first):
  - the outer script has the PIPE and TERM/HUP/INT traps;
  - the local-bash shim test: closing the reader of stdout while the script waits makes the shims die and `$P` disappear;
  - close() resolves only after both sessions' close() resolve;
  - cleanup calls closeNow;
  - the deadline covers the probe loop.
- [ ] `node tools/ci/pc-secrets.ts` is clean, and `corepack pnpm gate` passes.
