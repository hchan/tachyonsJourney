---
id: T-0355
title: "qa runs the browser on the GPU PC when it can, and falls back to the laptop"
kind: code
status: done
chapter: none
parent: T-0354
size: M
model: sonnet
depends: [T-0351, T-0353, T-0354, T-0359, T-0361, T-0362]
files: [tools/qa/remote.ts, tools/qa/remote.test.ts, tools/qa/run.ts, tools/qa/run.test.ts, tickets/done/T-0355-qa-remote-fallback.md]
---
## Goal
`corepack pnpm qa <suite...>` chooses where the headless browser runs. The owner asked: "if we can't connect to PC, then we fallback to local laptop".

- **Modes:**
  - `--local` always uses the laptop (today's path, unchanged).
  - `--remote` uses only the PC and fails with a clear message and no fallback.
  - With neither flag: auto, which tries the PC when a GPU config exists (`loadGpuConfig` in tools/gpu/config.ts loads without throwing), else the laptop.
- **New `tools/qa/remote.ts`:** an orchestrator with injectable deps (launchRemote, launchLocal, build, clock).
  - It returns `{ chrome: ChromeHandle, pageUrl, browserHost: 'pc' | 'local', fallbackReason?: string }`.
  - It falls back to the laptop on any `RemoteChromeError` (UNREACHABLE after the transport's retries, PC_BUSY, QUIET_HOURS, TIMEOUT, CHROME_FAILED), and on a config error in auto mode.
  - It also falls back on a software renderer: after connecting, read the WebGL renderer string (UNMASKED_RENDERER_WEBGL via a CDP evaluate). If it matches `/SwiftShader|llvmpipe|Basic Render|WARP/i`, close the remote handle and fall back with reason `SOFTWARE_RENDERER`.
- **Remote path in `run.ts`:**
  - The PC serves a production build, so always build into `<out>/dist` and point the suites at `pageUrl` from `RemoteChromeHandle`, not the local vite URL.
  - Don't start vite preview for a remote run. Do start it if we fall back.
- **Mid-run drop:** if the PC connection dies during the suites, close it, then rerun the whole suite list once on the laptop, with reason `DROPPED`.
- **Output:**
  - Print one line before the suites: `browser: pc` or `browser: local (fallback: <reason>)`.
  - `report.json` gains `browserHost`, `fallbackReason` (if any) and `webglRenderer`.
  - Update the usage text.
- **Cleanup:** always await `chrome.close()` on both paths, including errors and SIGINT, so the PC side ends cleanly (tunnel close is now a Promise, T-0362).

## Constraints
- Fakes only in tests: never open ssh, never read tools/gpu/local.json, `.env*` or `~/.ssh`. Tests point `TJ_GPU_CONFIG` at a temp file under ~/.scratch, or inject deps.
- Don't print the PC's host, IP or user; use the existing redact helpers. Avoid `<word>.local` and `<word>.lan` strings (pc-secrets).
- Don't edit tools/qa/remote-chrome.ts (T-0363 changes it in parallel) or anything in tools/gpu/.

## Acceptance
- [ ] Tests in tools/qa/remote.test.ts (fail first):
  - auto with no config uses local, with no reason;
  - each RemoteChromeError code falls back, with that code as the reason;
  - `--remote` rethrows with no fallback;
  - `--local` never calls launchRemote;
  - a software renderer closes the remote handle and falls back;
  - a mid-run drop reruns once locally;
  - the remote handle is closed on every path.
- [ ] tools/qa/run.test.ts covers flag parsing for `--remote` and `--local` (both at once is a usage error) and the new report.json fields.
- [ ] `node tools/ci/pc-secrets.ts` is clean, and `corepack pnpm gate` passes.
