---
id: T-0642
title: Make rembg use the GPU: onnxruntime-gpu build for CUDA 12 in the PC venv
kind: task
status: draft
chapter: none
parent: T-0043
size: S
model: sonnet
depends: []
files: [docs/art/GPU-ART.md]
---
## Goal
onnxruntime-gpu 1.32.0 in the art venv wants CUDA 13 libraries and cannot load its CUDA provider, so rembg runs on the CPU (1.8 s per 1024 px image). Pin an onnxruntime-gpu build for CUDA 12 inside the venv (no sudo), or add the CUDA 13 pip runtime libraries. Record the pin in GPU-ART.md section 13.

## Acceptance
- [ ] rembg with `u2net` reports the CUDA provider and runs under the GPU-lane lock.
- [ ] The new pin and timing are recorded in GPU-ART.md section 13.

## Notes / DO NOT
- Always name `u2net`; never the default `bria-rmbg`. No host, IP, user or token in the repo.
