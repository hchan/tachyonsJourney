---
id: T-0611
title: Design doc - run the gate on the GPU PC
kind: docs
status: ready
chapter: none
size: S
model: sonnet
priority: normal
depends: []
files: [docs/ci/REMOTE-GATE.md, docs/README.md]
---

## Goal

Write `docs/ci/REMOTE-GATE.md`; the whole remote gate is `(planned)`. Owner decisions (2026-12-01):

- Sync: a tar of `git ls-files -co --exclude-standard` sent through the existing `Transport.put` (`tools/gpu/transport*.ts`), not rsync. Never include `.env*`, `tools/gpu/local.json` or `.claude/settings.local.json`.
- PC changes are user-local only: no sudo. Node ≥ 22 and git must be present, or be installed user-locally.
- Auto mode prefers the PC when the laptop's 1-minute load is above 20, and falls back to the laptop when the PC is unreachable, busy, or in quiet hours (23:00-07:00).

Also cover: the PC layout `$HOME/tj-gate/<key>/` with a shared pnpm `--store-dir`, skipping `install --frozen-lockfile` when the lockfile hash is unchanged; a separate lock `$HOME/.tj-cpu-gate.lock`, not the GPU lane; guards (MemAvailable ≥ 4 GB, PC load ≤ 0.75 × cores, `nice`); streaming the log and returning `TJ_GATE_EXIT n`; sending output through `redact()`; and the tests that need git (ci, land, merge-ticket, pc-secrets, gpu-config): a shallow `.git` versus git on the PC. Never write host details. Do NOT run Prettier outside this file.

## Acceptance

- [ ] Every referenced path exists or is marked `(planned)`; the docs link checks pass.
- [ ] `corepack pnpm gate` exits 0.
