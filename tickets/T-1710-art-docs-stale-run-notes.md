---
id: T-1710
title: Art docs drop the leftover "not run" notes after the first PC runs
kind: docs
status: ready
chapter: none
parent: none
priority: low
size: XS
model: sonnet
depends: [T-1708, T-1709]
files: [docs/art/ASSET-PIPELINE.md, docs/art/GPU-ART.md]
---
## Goal
The docs review of T-1708 found leftover statements that the first concept runs on the PC made stale:
- `docs/art/GPU-ART.md` job-flow diagram (about lines 128-131): `art-job.ts` is "not yet run on the PC" and the stage scripts say "real PC run planned". Say the concept stage has run through `node tools/gpu/cli.ts run <spec.json>` and the other stages are `(planned)`. Check in `tools/gpu/` whether specs are built by `art-job.ts` or by hand; describe only what is true.
- `docs/art/GPU-ART.md` about line 211 lists T-0119 (acorn smoke job) as "blocked (owner at the PC)", and `docs/art/ASSET-PIPELINE.md` about lines 79-80 lists the smoke acorn as not built. Add that the concept step for the acorn was tried (five batches) and gave nothing usable; the rest of the smoke job is still open.
- `docs/art/GPU-ART.md` about line 270: give T-1706 as "T-1706 (done)".
- T-1709 has landed: `concept.py` now has an image-to-image mode (`init_image` and `strength` in the job, `pick_init`). Say it is built and not yet run on the PC, instead of `(planned)`.
- Optional: about line 229, "No art was generated" -> "No art was generated at install".

## Acceptance
- [ ] docs-reviewer clean: every path and command named exists, nothing planned is described as built, no contradictions between the two files.
- [ ] `node tools/ci/pc-secrets.ts` and `corepack pnpm test` pass.

## Notes / DO NOT
- No host, IP, user, alias or path of the GPU PC. Do not name job ids.
