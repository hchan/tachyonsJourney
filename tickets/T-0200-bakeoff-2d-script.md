---
id: T-0200
title: 2D bake-off script
kind: art
status: blocked
chapter: none
parent: T-0043
size: M
model: sonnet
depends: [T-0117, T-0198, T-0199]
files: [tools/gpu/bakeoff_2d.py, tools/gpu/test_bakeoff_2d.py]
---
## Goal
Run each prompt through Z-Image-Turbo and FLUX.2 klein 4B, record seconds and peak VRAM per image, write PNGs and a results JSON to the job output dir. Runs on the PC only; tests use a fake pipeline.

## Acceptance
- [ ] Tests with a fake pipeline pass without a GPU.
- [ ] Results JSON lists model, prompt id, seconds, peak VRAM.
- [ ] gate green.
