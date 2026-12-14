---
id: T-0361
title: "QA remote launcher: bounded hold, full kill, no lock fd leak, cleanup on every path"
kind: code
status: done
chapter: none
parent: T-0354
size: M
model: sonnet
depends: [T-0354]
files: [tools/qa/remote-chrome.ts, tools/qa/remote-chrome.test.ts, tickets/done/T-0361-remote-chrome-hardening.md]
---
## Goal
The code review of T-0354 (9ee5fec) found these issues. The PC is shared with another repo, whose lanes block on the two locks we hold.
1. **Blocker:** the final `cat >/dev/null` (remote-chrome.ts:~106) can hold Chrome and both locks forever after a laptop sleep or network drop. Cap it on the PC side with `timeout "$MAX_HOLD_S" cat >/dev/null`. `maxHoldS` is an option, default 1800, range-checked like the ports.
2. **Kill and fd leak:**
   - Launch Chrome with `setsid google-chrome ... 8>&- 9>&- &`, and python with `8>&- 9>&-`, so neither inherits the lock fds.
   - The trap sends `kill -TERM -- -"$CP"`, polls `kill -0` for up to 10 s, then sends `kill -KILL -- -"$CP"`. It does the same for the python PID, and runs `rm -rf "$P"` only after both are gone.
   - Still only PIDs this script started: no pkill, killall or patterns.
3. **Timeout vs lock wait:** the default `timeoutMs` comes from `lockWaitS`: 3 x lockWaitS (load guard plus two flock waits) + 60 s + 30 s margin. A busy PC must then give PC_BUSY, not TIMEOUT.
4. **Cleanup before the lock:** the outer trap (~line 113) also runs `rm -rf "$P"`, with `P` built the same way, so a PC_BUSY or QUIET_HOURS exit, a timeout or a drop leaves nothing on the PC.
5. **Minor fixes:**
   - `rm -rf "$P/profile" "$P/site"` before `mkdir`, so no stale DevToolsActivePort is picked up.
   - Check `tar` succeeded. Before `TJ_READY`, check `kill -0 "$HP"` and make a bounded probe of the http port (python3 `urllib` or bash `/dev/tcp`).
   - A bad runId is wrapped as `RemoteChromeError('CHROME_FAILED')`.
   - The local `tar` spawnSync gets a `timeout`.

## Acceptance
- [ ] Tests (fail first), using fakes only:
  - the script has `timeout` around `cat` and the setsid launch with `8>&- 9>&-`;
  - the trap has TERM, then a bounded `kill -0` poll, then KILL, then rm, in that order;
  - the outer trap removes `$P`;
  - with lockWaitS=600 the default timeout is at least 1890 s;
  - bad runId rejects CHROME_FAILED;
  - the script fails before TJ_READY when the http probe fails.
- [ ] Run the generated inner script under local bash where possible (fake HOME under ~/.scratch, fake `google-chrome` and `python3` shims on PATH) and show the trap kills both shims and removes the folder.
- [ ] `node tools/ci/pc-secrets.ts` is clean, and `corepack pnpm gate` passes.
