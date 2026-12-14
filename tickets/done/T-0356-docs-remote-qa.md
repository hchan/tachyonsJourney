---
id: T-0356
title: "Docs: QA browser on the GPU PC, the laptop fallback and the sharing rules"
kind: docs
status: done
chapter: none
parent: T-0355
size: S
model: sonnet
depends: [T-0355, T-0363]
files: [docs/TESTING.md, docs/art/GPU-TRANSPORT.md, tickets/done/T-0356-docs-remote-qa.md]
---
## Goal
Document what now exists (tools/qa/remote.ts, run.ts, remote-chrome.ts, tools/gpu/tunnel.ts, pc-lock.ts, chrome-flags.ts):
- **docs/TESTING.md:**
  - `qa` modes (auto, `--local`, `--remote`) and when each applies;
  - the `browser:` line, the fallback reasons, and the new report.json fields (`browserHost`, `fallbackReason`, `webglRenderer`);
  - that the build goes to `<out>/dist`.
- **docs/art/GPU-TRANSPORT.md:**
  - the remote browser path: WSL Chrome with d3d12, the upload, the tunnel, cleanup on every path;
  - the sharing rules with the other repo that uses the PC: both locks, no runs 23:00-07:00, the load and memory guards, the profile under `$HOME/tj-qa/<runId>`, kill only our own PIDs;
  - setup via the gitignored `tools/gpu/local.json`.
- Write `<gpu-host-alias>` for the PC; never a real host, IP or user. Avoid `<word>.local` and `<word>.lan` strings.
- Describe only what the code does (read it). Mark the first real run on the PC as not yet done.

## Acceptance
- [ ] Every command and path named exists. `node tools/ci/pc-secrets.ts` is clean, and `corepack pnpm gate` passes.
