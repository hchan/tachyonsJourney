---
id: T-0354
title: "QA: launch the headless browser inside WSL on the GPU PC (remote launcher)"
kind: code
status: done
chapter: none
parent: none
size: M
model: sonnet
depends: [T-0351, T-0353, T-0359]
files: [tools/qa/remote-chrome.ts, tools/qa/remote-chrome.test.ts, tickets/done/T-0354-qa-remote-chrome.md]
---
## Goal
A launcher that returns the same `ChromeHandle` shape as `launchChrome` (tools/qa/chrome.ts), but the browser runs inside WSL on the owner's RTX 4060 PC. The wiring into `qa` (and the fallback to the laptop) is T-0355; this ticket is the launcher only.

Probed on 2026-12-01: WSL distro Ubuntu has /usr/bin/google-chrome, /dev/dxg, libd3d12.so, Mesa 25.2 and python 3.12. The PC is shared with another repo, so every run is wrapped in `lockedScript` from tools/gpu/pc-lock.ts.

`launchRemoteChrome({ transport, cfg, openSession, spawnFn, distDir, runId, freePort })`, with everything injectable:
1. Pack `distDir` (the local production build) into a tarball under ~/.scratch/. Send it with `transport.put` to `profileDir(runId)/dist.tgz`.
2. Open ONE long-lived lock session: `openSession(spawnFn, sessionArgs(cfg, { argv: ['bash','-c', lockedScript(inner, { runId })] }), { marker: 'TJ_READY', timeoutMs })`. `inner` is a bash script that:
   - unpacks the tarball;
   - starts `python3 -m http.server <httpPort> --bind 127.0.0.1` in the dist folder;
   - starts google-chrome with `chromeArgs({ profile: <profileDir>/profile, gl: 'gpu' })` and `GPU_ENV` in its environment;
   - waits (bounded) for DevToolsActivePort, prints `TJ_CDP <port>` and `TJ_READY`;
   - holds with `cat` until stdin closes, with a `trap` on EXIT that kills only the two PIDs it started and runs `rm -rf` on its own `profileDir(runId)`.
3. Parse `TJ_CDP` from the session lines. Open a second session with `sessionArgs(cfg, { forwards: [[localPort, cdpPort]] })` (no argv means `-N`), and `freePort()` for `localPort`.
4. Return `{ port: localPort, pageUrl: 'http://127.0.0.1:<httpPort>/', host: 'pc', close(), cleanup() }`. `close` closes the forward session, then the lock session; the PC-side trap does the killing and deleting. `cleanup` is the synchronous best-effort version.
5. Errors are typed: `PC_BUSY` and `QUIET_HOURS` (via `classifyLockExit`), `UNREACHABLE`, `TIMEOUT`, and `CHROME_FAILED` when the session exits before `TJ_READY`. T-0355 falls back to the laptop on any of these. All messages go through `redact`.

Rules: no host, IP, user, key or token in code or tests (use `<gpu-host-alias>`); never read .env*, ~/.ssh or tools/gpu/local.json; no bare shell until/while sleep loops on this Mac (a bounded wait inside the generated PC-side script is fine); never use CDP `Input.dispatchKeyEvent`; the profile is never under $HOME/tte-offload.

## Acceptance
- [ ] Tests (fail first) with MockTransport, a fake openSession and a fake spawn, never connecting:
  - the put path is under `profileDir(runId)`;
  - the lock session's script contains the flocks and `TJ_LOCKED` before the chrome launch;
  - the chrome command has no "swiftshader" and has GALLIUM_DRIVER=d3d12;
  - the trap kills only `$!`-captured PIDs (no pkill or killall) and removes only its own run folder;
  - `TJ_CDP 41234` gives a forward to 41234;
  - exit 75 rejects PC_BUSY and exit 76 QUIET_HOURS; an exit before TJ_READY rejects CHROME_FAILED;
  - `close` closes both sessions in reverse order.
- [ ] `node tools/ci/pc-secrets.ts` is clean with all files staged (it scans tracked files only).
- [ ] `corepack pnpm gate` passes.
