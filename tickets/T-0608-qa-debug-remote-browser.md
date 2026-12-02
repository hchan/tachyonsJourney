---
id: T-0608
title: qa --debug dumps what the remote browser was doing
kind: ci
status: ready
chapter: none
size: M
model: sonnet
priority: high
depends: []
files: [tools/qa/cdp.ts, tools/qa/cdp.test.ts, tools/qa/remote-chrome.ts, tools/qa/remote-chrome.test.ts, tools/qa/run.ts, tools/qa/run.test.ts, docs/TESTING.md]
---

## Goal

Remote QA has failed with PageUnresponsiveError at every run since the probe landed (c85ce85, T-0420, 13:52); remote smoke passed at 13:01 and 13:20 before it. The PC's EXIT trap deletes chrome.log (`remote-chrome.ts` ~line 133), so no evidence survives. With `--debug`:

- write `<out>/debug/targets.json` (the `/json/list` target types and URLs), `probe.json` (timestamp of each probe try), and, after a probe failure, keep polling `Runtime.evaluate("1")` for up to 60 s and record the time to the first answer (or "none"), so we can tell "slow" from "hung";
- the PC script echoes the last 200 lines of chrome.log as `TJ_LOG` lines before it removes the profile; Chrome gets `--enable-logging=stderr`; the Mac side saves them, passed through `redact()`, to `<out>/debug/session.log`;
- no new files left on the PC.

Never write the PC's host, IP, user, alias or distro anywhere. Tests use fakes only; do not run on the PC. Do NOT run Prettier outside these files.

## Acceptance

- [ ] Tests: the debug files are written; `TJ_LOG` lines are redacted; nothing changes without `--debug`.
- [ ] `docs/TESTING.md` documents `--debug`.
- [ ] `corepack pnpm gate` exits 0.
