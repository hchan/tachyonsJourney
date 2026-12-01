---
id: T-0117
title: GPU scripts, part 1 - concept images and background cutout
kind: task
status: draft
chapter: none
parent: T-0043
size: M
model: sonnet
depends: []
files: [tools/gpu/requirements.txt, tools/gpu/manifest.py, tools/gpu/concept.py, tools/gpu/cutout.py, tools/gpu/test_manifest.py]
---
## Goal
Python scripts that the job server runs on the PC (WSL venv `~/tj-art/venv`). See `docs/art/GPU-ART.md` sections 3 and 5.

- `requirements.txt`: pinned versions of diffusers, transformers, accelerate, safetensors, rembg, pillow. PyTorch is installed separately (CUDA wheel), so it is not pinned here; say so in a comment.
- `manifest.py`: pure helpers (no torch import) that write the stage record JSON: tool, model repo id, revision, licence, seeds, prompt, input and output sha256s, start and end time. No host, user or path outside the job folder.
- `concept.py`: SDXL 1.0 base by default (FLUX.1 schnell with `--model flux-schnell`), fp16, model CPU offload and VAE tiling so it fits 8 GB, fixed seeds, N images at 1024 px, the style-bible negative prompt, writes PNGs and a stage record to `--out`.
- `cutout.py`: rembg with `u2net` (or `isnet-general-use`), centred square transparent PNG with a margin, stage record.
- Model revisions are arguments with pinned defaults; refuse the deny-list (Hunyuan3D, FLUX.1-dev, briaai RMBG).

## Acceptance
- [ ] `python3 -I -m unittest discover -s tools/gpu -p 'test_*.py'` passes on the Mac without a GPU or torch: stage record fields, sha256s, deny-list refusal, no absolute paths outside `--out` in the record.
- [ ] The tests fail with `manifest.py` removed.
- [ ] Real GPU runs are in T-0119, not here.

## Notes / DO NOT
- Heavy imports (torch, diffusers, rembg) only inside `main()`, so tests and `--help` work without them.
- No Hugging Face token handling: the PC's own `huggingface-cli login` provides it.
