---
id: T-0117
title: GPU stage scripts, part 1 - concept and cutout
kind: task
status: ready
chapter: none
parent: T-0043
size: M
model: sonnet
depends: []
files: [tools/gpu/requirements.txt, tools/gpu/stages/_manifest.py, tools/gpu/stages/concept.py, tools/gpu/stages/cutout.py, tools/gpu/stages/test_stages.py]
---
## Goal
Stage scripts in the form `tools/ci/art-job.ts` already calls (`python3 stages/<stage>.py --job job.json`, inputs in `in/`, outputs at the `out/...` paths `art-job.ts` sets). Read `art-job.ts` first for the job.json fields.

- `requirements.txt`: exact pins measured on 2026-12-01: diffusers 0.35.2, transformers 4.57.6, accelerate 1.16.0, safetensors 0.8.0, huggingface_hub 0.36.2, rembg 2.0.88, onnxruntime-gpu 1.32.0, pillow 13.0.0, numpy 2.5.4, trimesh 5.2.2, omegaconf 2.4.0, einops 0.8.2, xatlas 0.0.11, moderngl 5.13.0, scikit-image 0.26.0. Add comments: torch 2.14.1+cu126 comes from the cu126 index and isn't pinned here; transformers must stay below 5 (TripoSR's DINO fails to load).
- `_manifest.py`: pure; writes the stage record (model, revision, licence, seeds, prompt, sha256 of inputs and outputs, times). Uses no path outside the job folder.
- `concept.py`: SDXL base, default revision `462165984030d82259a11f4367a4eed129e94a7b`, fp16, CPU offload and VAE tiling, 1024 px, seeds from job.json, the negative prompt from STYLE-BIBLE.
- `cutout.py`: `rembg.new_session("u2net")`, called by name. Output is a centred square transparent PNG.

## Acceptance
- [ ] `python3 -I -m unittest discover -s tools/gpu/stages` passes with no torch: record fields, sha256s, refusal of denied models (FLUX.1-dev, Hunyuan3D, briaai), no absolute paths.
- [ ] A test fails if any `new_session(` call in `tools/gpu/stages/` has no model name.

## Notes / DO NOT
- Heavy imports only inside `main()`. No HF token handling. No real GPU run (T-0119).
