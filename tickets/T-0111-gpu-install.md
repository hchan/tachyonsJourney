---
id: T-0111
title: Owner at the PC installs the art stack in WSL
kind: task
status: blocked
chapter: none
parent: T-0043
size: S
model: opus
depends: [T-0110, T-0117]
files: [tickets/T-0111-gpu-install.md]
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
