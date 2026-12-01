---
id: T-0116
title: Mac-side art job spec builder and submit wrapper
kind: ci
status: draft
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
- `submit(spec)`: writes the spec to `~/.scratch/tj-art/specs/<id>.json` and runs the command in `TJ_JOBS_SUBMIT` with that path. Missing variable: exit 97 with a message naming the variable. Never prints env values. Results are fetched to `~/.scratch/tj-art/<job-id>/`.
- CLI: `node tools/ci/art-job.ts <stage> [--input file]... [--seed n]... [--prompt text] [--dry-run]`; `--dry-run` prints the spec and submits nothing.

## Acceptance
- [ ] `tools/ci/art-job.test.ts` covers: a concept spec has pinned revisions and seeds; an unknown stage exits 2; a denied model throws; `TJ_JOBS_SUBMIT` unset exits 97; with fake `TJ_GPU_HOST`, `TJ_GPU_KEY` and `TJ_JOBS_SUBMIT` values set, neither the spec nor stdout or stderr contains them.
- [ ] The tests fail with the script removed.

## Notes / DO NOT
- Blocked in practice on T-0110 for the spec format; fix `depends` and the format here first.
- Never ssh, scp or rsync directly. No new dependencies, no `package.json` change.
