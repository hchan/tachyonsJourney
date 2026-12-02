---
id: T-0748
title: GPU lane - a second remote Chrome start right after a passing smoke never answers a probe
kind: fix
status: ready
chapter: none
priority: high
size: S
model: sonnet
depends: [T-0734, T-0691]
files: [tools/qa/remote-chrome.ts, tools/qa/remote-chrome.test.ts, docs/qa/REMOTE-PROBE.md]
---
## Goal
Proof attempt 2 (T-0692, 2026-12-01): `smoke --remote` passed at 19:32:56 on the real RTX 4060 (ANGLE D3D12). The `play --remote` that started at 19:33:28 failed with `CHROME_FAILED` "did not answer a probe. Last try: timeout" at stage renderer. Reports are in `~/.scratch/qa-runs/proof2-1-smoke` and `proof2-1-play`.

Hypothesis: the first session leaves Chrome, GPU-process or profile state behind under `$HOME/tj-qa/`, or a port or tunnel is still in use. Diagnose with `--debug`, using **at most 3 remote runs**, between 07:00 and 22:30 only, under the GPU-lane lock. Then fix teardown or startup in `remote-chrome.ts`, for example: kill only our own Chrome PIDs, wait for them to exit, use a fresh profile directory per run, and check the port is free. Record what you found in REMOTE-PROBE.md.
## Acceptance
- [ ] Test (fails first) for the teardown or startup change, using fakes.
- [ ] `smoke --remote` followed at once by `play --remote` both pass. Record both report paths.
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
Never write the host, IP, user, key or alias. Run `node tools/ci/pc-secrets.ts` first. Kill only our own PIDs on the PC. Nothing under ~/tte-offload or ~/tamingTheElements. No sudo, no Windows changes, and never `wsl --shutdown`.
