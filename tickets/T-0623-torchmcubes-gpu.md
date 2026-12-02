---
id: T-0623
title: GPU torchmcubes for TripoSR (needs an owner sudo step)
kind: task
status: draft
chapter: none
parent: T-0043
size: S
model: opus
depends: []
files: [docs/art/GPU-ART.md]
---
## Goal
The torchmcubes CUDA build fails (system CUDA 12.0 toolkit, torch cu126), so a scikit-image CPU shim stands in (mesh step about 10 s). The owner runs `sudo apt install cuda-toolkit-12-6` from NVIDIA's WSL-Ubuntu repo (not Ubuntu's `nvidia-cuda-toolkit`); then rebuild torchmcubes in the venv and delete the shim folder.

## Acceptance
- [ ] torchmcubes imports as a real package, not the shim, and returns CUDA tensors.
- [ ] The result is recorded in GPU-ART.md section 13.

## Notes / DO NOT
- Blocked on the owner's sudo step; an agent never runs sudo. Optional: the CPU shim is adequate.
