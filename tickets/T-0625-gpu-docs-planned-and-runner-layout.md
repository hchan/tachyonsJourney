---
id: T-0625
title: GPU docs - clear stale (planned) marks and describe the new job layout
kind: docs
status: draft
chapter: none
parent: T-0043
priority: high
size: S
model: sonnet
depends: [T-0619]
files: [docs/art/GPU-ART.md, docs/art/GPU-TRANSPORT.md]
---

## Goal

`corepack pnpm gate` fails on `docs-planned`: GPU-ART.md lines 169 and 220 and GPU-TRANSPORT.md line 203 say (planned) but T-0117 is done. Remove them. Also document T-0619: the job folder is now the working directory (inputs, `job.json`, `stages/` and `out/` sit directly in `tj-art/<id>/`), stages run with the art venv python via the `python: 'art-venv'` and `env: ['HF_HOME']` spec fields, and pull fetches `out/...` paths including manifests and extra-seed images.

## Acceptance

- [ ] `node tools/ci/docs-planned.ts` exits 0.
- [ ] `corepack pnpm gate` exits 0.
