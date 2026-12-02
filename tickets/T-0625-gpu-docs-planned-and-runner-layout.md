---
id: T-0625
title: Re-land T-0118 stage scripts with GPU docs (planned) marks cleared and the job layout described
kind: docs
status: ready
chapter: none
parent: T-0043
priority: high
size: S
model: sonnet
depends: [T-0619]
files: [docs/art/GPU-ART.md, docs/art/GPU-TRANSPORT.md, tools/gpu/stages/mesh.py, tools/gpu/stages/cleanup.py, tools/gpu/stages/sprites.py, tools/gpu/stages/blender_cleanup.py, tools/gpu/stages/blender_sprites.py, tools/gpu/stages/test_mesh.py]
---
## Goal
T-0118 (mesh, cleanup and sprites stages) was reverted by landing (c0d35dc) only because `docs-planned` failed: GPU-ART.md line ~222 and GPU-TRANSPORT.md line ~205 still mark that work `(planned)`, and the ticket turned done. Re-land it the safe way, never by merging the old branch:

1. `git checkout 69dd85f -- tools/gpu/stages/mesh.py tools/gpu/stages/cleanup.py tools/gpu/stages/sprites.py tools/gpu/stages/blender_cleanup.py tools/gpu/stages/blender_sprites.py tools/gpu/stages/test_mesh.py`. Check they still fit T-0619's runner layout (job folder is the working dir; stages write `out/...`).
2. Reword the two doc lines so they describe what exists and drop every `(planned)` mark naming T-0117 or T-0118. Blender scripts are untested against real Blender; say so plainly without `(planned)`.
3. Document T-0619 from `tools/gpu/runner.ts` and `tools/gpu/job.ts`:
- the job folder `tj-art/<id>/` is the working directory, holding the inputs, `job.json`, `stages/` and `out/`
- the `python: 'art-venv'` and `env: ['HF_HOME']` spec fields
- pull fetches `out/...`, including the manifests and the extra-seed images
## Acceptance
- [ ] `node tools/ci/docs-planned.ts` exits 0, also with T-0118 treated as done (grep: no `(planned)` line names T-0117 or T-0118)
- [ ] `python3 -I -m unittest discover -s tools/gpu/stages` exits 0
- [ ] `corepack pnpm gate` exits 0
## Notes / DO NOT
Describe only what the code does. Never write a host, IP, user, key path or token.
