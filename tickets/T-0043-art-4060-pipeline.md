---
id: T-0043
title: AI-3D art pipeline on the 4060 (recon first, owner at the PC for installs)
kind: art
status: blocked
chapter: none
parent: none
size: L
model: opus
depends: []
files: [docs/art/GPU-ART.md, tools/gpu/**]
---
## Goal
Plan: SDXL concepts, TripoSR (MIT) and Stable Fast 3D, headless Blender in WSL for cleanup and sprite renders; planets, black hole and wormhole stay procedural in three.js. Avoid Hunyuan3D (licence excludes EU, UK, South Korea) and TRELLIS (needs 16 GB). Stage 0 is a read-only recon via the shared job server; installs need the owner at the PC (Hugging Face licence and token). Never put the PC host, IP, user, key or tokens in the repo. Needs an art-director agent and a provenance row per asset.

## Acceptance
- [ ] Recon report; a smoke job turns one image into a GLB and a sprite.
