---
id: T-0690
title: GPU lane proof - record run 1 failure and its docs index row
kind: docs
status: ready
chapter: none
size: S
model: sonnet
priority: high
depends: []
files: [docs/qa/gpu-lane-proof.md, docs/README.md]
---

## Goal

T-0610's first proof run failed; its branch `t-0610` holds the record but must not land (landing would mark T-0610 done). Bring over only the record:

1. `git checkout t-0610 -- docs/qa/gpu-lane-proof.md` (file already written; keep its text, only fix facts if a path is wrong).
2. Add one row for it to the `docs/README.md` index, in the QA section, matching the existing row style.
3. Run `node tools/ci/pc-secrets.ts`: no host, IP, user, alias or distro anywhere (use `<gpu-host-alias>`).

Another builder (T-0652) writes `docs/qa/REMOTE-PROBE.md`; do not add its row here. Do NOT run Prettier outside these files.

## Acceptance

- [ ] `docs/qa/gpu-lane-proof.md` matches the t-0610 copy; index row present; pc-secrets clean.
- [ ] `corepack pnpm gate` exits 0.
