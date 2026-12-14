---
id: T-0363
title: "QA remote launcher: a signal runs the PC-side cleanup at once"
kind: code
status: done
chapter: none
parent: T-0361
size: S
model: sonnet
depends: [T-0361]
files: [tools/qa/remote-chrome.ts, tools/qa/remote-chrome.test.ts, tickets/done/T-0363-remote-chrome-prompt-trap.md]
---
## Goal
The T-0361 builder found this. The inner script holds the session with a foreground `timeout "$MAX_HOLD_S" cat >/dev/null`, and bash runs a trap only after the foreground command returns. So a TERM or HUP from sshd (for example after a network drop) waits up to MAX_HOLD_S (30 min) before the cleanup kills Chrome and releases the other repo's locks.

The fix: run the hold in the background and wait on it, `timeout "$MAX_HOLD_S" cat >/dev/null & HOLD=$!; wait "$HOLD"`. `wait` returns at once on a trapped signal. The trap also kills `$HOLD`. Keep the end-of-input path working: when stdin ends, cat exits and the normal cleanup runs. Make sure the background cat still reads the session's stdin (bash points a background job's stdin at /dev/null in non-interactive shells unless it is redirected explicitly, e.g. `<&0` saved as fd 3 first).

## Acceptance
- [ ] Local-bash shim test (as in T-0361; fake HOME under ~/.scratch): sending SIGTERM to the inner script with stdin still open makes the cleanup run within about 15 s (shims killed, run folder removed). Ending stdin still cleans up.
- [ ] The existing remote-chrome tests still pass. `node tools/ci/pc-secrets.ts` is clean, and `corepack pnpm gate` passes.
