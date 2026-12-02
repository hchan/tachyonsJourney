---
id: T-0692
title: GPU lane proof, attempt 2
kind: process
status: ready
chapter: none
size: S
model: sonnet
priority: high
depends: [T-0652, T-0690, T-0691]
files: [docs/qa/gpu-lane-proof.md]
---

## Goal

Repeat T-0610's proof: `qa smoke --remote --out ~/.scratch/qa-runs/proof2-N-smoke` then `qa play --remote --out ~/.scratch/qa-runs/proof2-N-play`, for N = 1, 2. At most 4 runs. Stop at the first failure and record it; do not retry or debug.

- Start only between 07:00 and 21:00 by the laptop clock; never start a run after 22:00; be done by 22:30.
- Rely on the tool's GPU-lane lock and busy guards. A `PC_BUSY` or lock wait that times out is recorded as "busy, stopped", not a failure.
- No sudo, apt, Windows changes or `wsl --shutdown`; nothing under other projects' folders. Never read `.env*` or `~/.ssh`.
- Use `<gpu-host-alias>` only; run `node tools/ci/pc-secrets.ts` before committing.

Add an "Attempt 2" section with the run table (browserHost, webglRenderer, pageReadyMs, duration, result) to `docs/qa/gpu-lane-proof.md`. Do NOT run Prettier outside this file.

## Acceptance

- [ ] Four reports with `browserHost: pc`, the RTX 4060 in `webglRenderer`, no `fallbackReason`, every suite ok; or the first failure recorded with its report.
- [ ] `corepack pnpm gate` exits 0.
