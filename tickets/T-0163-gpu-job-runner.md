---
id: T-0163
title: Job spec and resumable push, run, pull
kind: ci
status: draft
chapter: none
parent: T-0043
size: M
model: sonnet
depends: [T-0161, T-0162]
files: [tools/gpu/job.ts, tools/gpu/runner.ts, tools/gpu/cli.ts, tools/ci/gpu-runner.test.ts]
---
## Goal
JobSpec with deny-list; jobId = stage + 12 hex of sha256 of the canonical spec, so a rerun resumes. State in ~/.scratch/tj-art/<id>/state.json (pushed, started, exited, pulled). Run detached under flock with an exit file polled by Node timers (no shell sleep loop); pull verifies sha256 and refuses paths escaping the destination. Per-phase timeouts. OWNER DECIDED 2026-11-30: use direct WSL when preflight says the PC is reachable; when it is not (UNREACHABLE, VPN, DHCP change) write the job to a local queue under ~/.scratch/tj-art/queue/ and exit cleanly, to be run later with `cli.ts drain`. Replaces T-0116's spec; the shared job server stays optional.

## Acceptance
- [ ] Mock tests: full run; crash after push resumes without re-upload; hash mismatch re-pulls; timeout gives 124; ../ path refused.
- [ ] Tests fail with the module removed. corepack pnpm gate green.

## Opus plan 2026-11-30 (rewrite)
"Direct" means submit to the PC's GPU lane (pueue-based job server, with its VRAM watchdog and art window), not a raw detached run: two raw jobs could fight over the 8 GB card. Keep what is new here: jobId hash, sha256 checks on pull, refuse `../` paths, local queue under `~/.scratch/tj-art/queue/` with `cli.ts drain`. Queued specs hold no absolute paths; drain is idempotent (same jobId); old jobs expire.
