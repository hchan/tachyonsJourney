---
id: T-0770
title: Remote QA retries once after a settle wait when the GPU process never starts
kind: tooling
status: ready
chapter: none
priority: high
size: S
model: sonnet
depends: [T-0748]
files: [tools/qa/remote-chrome.ts, tools/qa/remote-chrome.test.ts, docs/qa/REMOTE-PROBE.md]
---
## Goal
A second remote Chrome start soon after a passing run still fails (CHROME_FAILED, stage renderer, all probes time out; session.log has no `gpu-process` InitializeSandbox line). T-0748's reap + 5 s settle did not fix it (proof3, ~/.scratch/qa-runs/proof3-play). A lone run a minute later works. Within the same lane-lock hold: when the renderer probe fails and session.log shows no GPU-process start, tear Chrome down (own PIDs only), wait `GPU_RETRY_WAIT_S` (60 s), and start Chrome once more with a fresh profile and port. Log `chrome: retry after GPU start failure`. A second failure reports CHROME_FAILED as today (then the normal laptop fallback applies unless `--remote`).
## Acceptance
- [ ] Unit tests with the fake transport (fail first): one retry on a no-GPU-process renderer failure; no retry on other failure kinds; at most one retry; the wait stays inside the lock hold.
- [ ] Live: `qa smoke --remote` then `qa play --remote` back to back; the second reaches a working page (record which attempt). At most 3 remote runs, 07:00-22:30.
- [ ] `corepack pnpm gate` exits 0; `node tools/ci/pc-secrets.ts` clean.
## Notes / DO NOT
Never record host details. No installs, no Windows/driver changes, never `wsl --shutdown`. Kill only our own PIDs.
