---
id: T-0200
title: 2D bake-off script
kind: art
status: ready
chapter: none
parent: T-0043
size: M
model: sonnet
depends: [T-0117, T-0198, T-0199]
priority: low
files: [tools/gpu/stages/bakeoff_2d.py, tools/gpu/stages/test_bakeoff_2d.py]
---
## Goal
Run each prompt through Z-Image-Turbo and FLUX.2 klein 4B, record seconds and peak VRAM per image, write PNGs and a results JSON to the job output dir. Runs on the PC only; tests use a fake pipeline.

## Acceptance
- [ ] Tests with a fake pipeline pass without a GPU.
- [ ] Results JSON lists model, prompt id, seconds, peak VRAM.
- [ ] gate green.

## Notes (main session, 2026-12-20)
- Unblocked: every dependency is done, and this ticket is the script plus fake-pipeline tests only. Running it on the PC is T-0202 (owner at the PC).
- Files moved under `tools/gpu/stages/`, next to `concept.py`, `cutout.py` and `mesh.py`; reuse their helpers and `_manifest.py` rather than copying code. Prompts come from `art/bakeoff/prompts.json` (T-0199).
- The tests must run without torch or a GPU: `python3 -I -m unittest discover -s tools/gpu/stages` (all tests in the folder pass). Never download a model in a test.
- No host, IP, user, key or token anywhere; `node tools/ci/pc-secrets.ts` passes.
