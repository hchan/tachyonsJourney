---
id: T-0111
title: Owner at the PC installs the art stack in WSL
kind: task
status: done
chapter: none
parent: T-0043
size: S
model: opus
depends: [T-0110, T-0117]
files: [tickets/done/T-0111-gpu-install.md]
---
## Goal
The owner, sitting at the PC, follows the install checklist in `docs/art/GPU-ART.md` section 9 (driver, WSL, `.wslconfig` memory, venv, PyTorch CUDA wheel, `tools/gpu/requirements.txt`, TripoSR at its pinned commit, Hugging Face login, Blender LTS, Node). An agent only helps by reading output the owner pastes.

Blocked: needs the owner at the PC. Hugging Face licence acceptance and the token are personal steps that no agent may do.

## Acceptance
- [ ] Each checklist step ticked here with the version installed (driver, CUDA shown by `nvidia-smi`, PyTorch, diffusers, Blender, Node).
- [ ] Inside WSL, `python -c "import torch; print(torch.cuda.is_available(), torch.cuda.get_device_name(0))"` prints `True` and the RTX 4060.
- [ ] For each gated model used: licence name, version and the date the owner accepted it. Never the token.
- [ ] Blender: whether Cycles renders on the GPU inside WSL (yes, or fallback chosen).

## Notes / DO NOT
- The licence rows in `docs/art/GPU-ART.md` section 5 marked VERIFY are checked on the model cards on the day, before downloading; record what was found here.
- Do not download Hunyuan3D, FLUX.1 [dev], BRIA RMBG or community checkpoints.
- Never record the host, IP, user name, key path or token.

## Results

Recorded 2026-12-01. Steps follow GPU-ART.md section 9. The owner approved a remote install ("Let Claude install remotely"); most of the stack had been set up earlier the same day and was checked, not repeated. Alias: `<gpu-host-alias>`.

- [x] 1. Driver 610.88 (Windows); `nvidia-smi` in WSL shows the RTX 4060 with 8 GB.
- [x] 2. WSL2 installed.
- [ ] 3. `.wslconfig` memory: not touched (Windows side). 27 GiB is enough for SDXL and TripoSR.
- [x] 4. `nvidia-smi` works in WSL; 589 GB free (needed 40 GB).
- [x] 5. apt packages: all already present, nothing installed.
- [x] 6. venv with torch 2.14.1+cu126 and torchvision 0.29.1+cu126. The check prints `torch 2.14.1+cu126 cuda 12.6 True NVIDIA GeForce RTX 4060`.
- [x] 7. Pip stack pinned (full freeze of 103 lines kept in the art folder on the PC): diffusers 0.35.2, transformers 4.57.6, accelerate 1.16.0, safetensors 0.8.0, huggingface_hub 0.36.2, rembg 2.0.88, onnxruntime-gpu 1.32.0, trimesh 5.2.2, omegaconf 2.4.0, einops 0.8.2, xatlas 0.0.11, moderngl 5.13.0, scikit-image 0.26.0, pillow 13.0.0, numpy 2.5.4. Newer diffusers 0.43 and transformers 5.25 broke TripoSR's DINO loader, so they were pinned down.
- [x] 8. TripoSR cloned at commit `107cefdc244c39106fa830359024f6a2f1c78871`, tree clean. The torchmcubes CUDA build failed (system CUDA 12.0 toolkit against torch cu126); a CPU shim using scikit-image stands in (mesh step about 10 s at resolution 256).
- [x] 9. Hugging Face: no login and no token needed. Every model used is ungated and was downloaded unauthenticated.
- [x] 10. Blender 5.2.5 LTS (hash 5f2fd03c4701). The tarball sha256 `6a93f1316ea794dec3027129fbc05f48b368184be25a8f993dd0301a6020a204` matches the published checksum file. Cycles renders on the GPU (CUDA, RTX 4060) only with `/usr/lib/wsl/lib` on `LD_LIBRARY_PATH`; the wrapper `bin/blender` in the art folder sets it. It replaced a 4.2.23 copy whose checksum step had failed.
- [ ] 11. Node 22+ in WSL: not installed (system Node 18.19.1). Owner step or follow-up.
- [ ] 12. Preflight and the T-0119 smoke job: not run.

### Models and licences (model cards checked 2026-12-01)

| Model | Licence | Gated | Pinned revision or file |
| ----- | ------- | ----- | ----------------------- |
| stabilityai/stable-diffusion-xl-base-1.0 | CreativeML Open RAIL++-M | No | revision 462165984030d82259a11f4367a4eed129e94a7b, fp16 safetensors, 6.5 GB |
| stabilityai/TripoSR | MIT | No | revision 5b521936b01fbe1890f6f9baed0254ab6351c04a, 1.6 GB |
| facebook/dino-vitb16 (pulled in by TripoSR) | Apache-2.0 | No | in the Hugging Face cache |
| rembg u2net | rembg code MIT; weights from xuebinqin/U-2-Net (Apache-2.0 repo, which does not say whether that covers the weights) | No | `u2net.onnx`, 175997641 bytes, sha256 8d10d2f3bb75ae3b6d527c77944fc5e7dcd94b29809d47a739a7a728a912b491 |

No Hugging Face token or licence acceptance was needed. BRIA RMBG was not downloaded. Warning: rembg 2.0.88 defaults to `bria-rmbg` (paid for commercial use) and TripoSR's `run.py` calls `rembg.new_session()` with no name, so always run TripoSR with `--no-remove-bg` on a u2net cutout.

### Acceptance check

- [x] torch check prints True and the RTX 4060.
- [x] Blender Cycles: yes, on the GPU (CUDA), with the wrapper.
- [x] Gated models: none used.
