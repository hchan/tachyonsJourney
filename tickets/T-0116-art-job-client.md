---
id: T-0116
title: Mac-side art job spec builder and submit wrapper
kind: ci
status: dropped
chapter: none
parent: T-0043
size: S
model: sonnet
depends: [T-0110]
files: [tools/ci/art-job.ts, tools/ci/art-job.test.ts]
---
## Goal
Build and submit GPU art jobs without any machine detail in the repo. See `docs/art/GPU-ART.md` sections 3 and 6.

- `buildJob({ stage, inputs, prompt?, seeds?, models })`: pure; returns the job spec in the format T-0110 records (project `tachyonsJourney`, lane, stage, `tools/gpu/<stage>.py` and its arguments, model repo ids with revisions, seeds, input sha256s). Stages: `concept`, `cutout`, `mesh`, `cleanup`, `sprites`. Refuses denied models (same list as T-0114).
- `submit(spec)`: writes the spec to `~/.scratch/tj-art/specs/<id>.json` and hands it to the existing GPU runner (`node tools/gpu/cli.ts run <spec.json>`, see `docs/art/GPU-TRANSPORT.md`). No submit command variable: connection config (`TJ_GPU_HOST`, `TJ_GPU_DISTRO`, `TJ_GPU_MODE` or the gitignored `local.json` in `tools/gpu`) is the runner's job; a missing key exits 97 there. Never prints config values. Results are fetched to `~/.scratch/tj-art/<job-id>/`.
- CLI: `node tools/ci/art-job.ts <stage> [--input file]... [--seed n]... [--prompt text] [--dry-run]`; `--dry-run` prints the spec and submits nothing.

## Acceptance
- [ ] `tools/ci/art-job.test.ts` covers: a concept spec has pinned revisions and seeds; an unknown stage exits 2; a denied model throws; missing GPU config exits 97 (from the runner); with fake `TJ_GPU_HOST` and `TJ_GPU_DISTRO` values set, neither the spec nor stdout or stderr contains them.
- [ ] The tests fail with the script removed.

## Notes / DO NOT
- Blocked in practice on T-0110 for the spec format; fix `depends` and the format here first.
- Never ssh, scp or rsync directly. No new dependencies, no `package.json` change.

Dropped: superseded by T-0491 (tools/ci/art-job.ts).
