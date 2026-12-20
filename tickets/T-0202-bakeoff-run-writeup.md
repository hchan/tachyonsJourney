---
id: T-0202
title: Run the bake-off and write it up
kind: art
status: blocked
chapter: none
parent: T-0043
size: M
model: sonnet
depends: [T-0111, T-0163, T-0200, T-0201]
files: [docs/art/BAKEOFF.md]
---
## Goal
Owner at the PC: run the bake-off through the GPU transport, fetch results into ~/.scratch/tj-art/, build a contact sheet, score on the weights in the Opus plan and record the winners in BAKEOFF.md. The owner picks the winners; copy only chosen assets into public/assets with LICENSES.md rows.

## Acceptance
- [ ] BAKEOFF.md has scores and the owner's choice.
- [ ] No host, IP, user or key in the repo.

## Notes (main session, 2026-12-20)
- The scripts landed: `tools/gpu/stages/bakeoff_2d.py` (T-0200) and `bakeoff_3d.py` (T-0201). Each keeps its own model list (`MODELS`, `CUTOUT_MODELS`), because the candidates are not in `ALLOWED_MODELS` (`tools/gpu/stages/_manifest.py` and `tools/ci/art-job.ts`). Bake-off output never ships.
- Before any winner's output goes into `public/assets/`, read that model's full LICENSE file (GPU-ART section 6 lists it as a VERIFY item), record the commit hash, and add the model to both `ALLOWED_MODELS` lists and `LICENCES` in one ticket.
- The real pipelines are untested: step counts, guidance and the `DiffusionPipeline` loader are first exercised on this run.
