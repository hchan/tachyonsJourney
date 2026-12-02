---
id: T-0652
title: GPU lane - find and fix why the remote page never answers the probe
kind: fix
status: ready
chapter: none
size: M
model: sonnet
priority: high
depends: []
files: [tools/qa/cdp.ts, tools/qa/cdp.test.ts, tools/qa/remote-chrome.ts, tools/qa/remote-chrome.test.ts, tools/qa/remote.ts, tools/qa/remote.test.ts, tools/qa/run.ts, tools/qa/run.test.ts, tools/qa/chrome-flags.ts, tools/qa/chrome-flags.test.ts, docs/qa/REMOTE-PROBE.md]
---

## Goal

T-0610's first proof run (2026-12-01 ~18:55) failed again: `qa smoke --remote` builds, then "The browser page did not answer a probe." (exit 2), even with T-0609's 60 s deadline and `pickPageTarget`. `--local` passes. Log: `~/.scratch/qa-runs/proof1-smoke.log`.

1. Diagnose: run once `corepack pnpm qa smoke --remote --debug --out ~/.scratch/qa-runs/diag1` (07:00-22:30 only, same PC rules as every remote run: the tool's GPU-lane lock and busy guards; no sudo/apt/Windows changes, no `wsl --shutdown`, nothing under other projects' folders). Read `debug/` (targets, probe tries, PC browser log). Find the root cause (for example: page target is a blank/extension/service-worker page, the tunnel forwards the wrong port, the origin is not reachable from the PC browser, GPU-process crash, a flag the PC Chrome rejects).
2. Fix the cause in tools/qa with a test using fakes that reproduces it (fails first). Run the diagnosis once more to confirm it passes; at most 3 remote runs in total.
3. Write `docs/qa/REMOTE-PROBE.md`: symptom, cause, fix, how to use `--debug`. Add its row to `docs/README.md` index is NOT allowed (shared index): instead put an `Index:` line in the commit body; main session adds it.

Never write the host, IP, user, alias, distro or tokens anywhere (use `<gpu-host-alias>`); run `node tools/ci/pc-secrets.ts`. Never read `.env*` or `~/.ssh`. Do NOT run Prettier outside these files.

## Acceptance

- [ ] Root cause stated with evidence from `debug/`.
- [ ] Test (fails first) for the fix; one remote smoke after the fix gives `browserHost: pc` and a report.
- [ ] `corepack pnpm gate` exits 0 (except a docs-index failure for REMOTE-PROBE.md, reported).
