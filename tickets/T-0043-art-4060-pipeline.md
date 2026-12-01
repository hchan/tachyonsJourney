---
id: T-0043
title: AI-3D art pipeline on the 4060 (recon first, owner at the PC for installs)
kind: epic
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

## Plan and children (planner, 2026-11-30)
Full plan: `docs/art/GPU-ART.md` (art direction, stages, budgets, model licences with VERIFY items, job flow, provenance, AI disclosure, owner install checklist). This ticket now only groups the children below; it is done when T-0119 is.

- T-0110 read-only PC recon through the job server (blocked: job server access for this repo)
- T-0111 owner installs the stack in WSL (blocked: owner at the PC)
- T-0112 style bible, asset list, art-director agent
- T-0113 GLB budget check (`tools/ci/glb-budget.ts`)
- T-0114 provenance manifest check (`tools/ci/art-provenance.ts`)
- T-0115 PC secrets scan (`tools/ci/pc-secrets.ts`)
- T-0116 Mac job spec builder and submit wrapper (after T-0110)
- T-0117 GPU scripts: concept and cutout
- T-0118 GPU scripts: image to 3D, Blender cleanup, sprite bake
- T-0119 smoke job: the acorn (blocked: owner at the PC)

Scripts live in `tools/gpu/` and `tools/ci/` (this ticket's `files:` covered only `tools/gpu/**`; the checks sit in `tools/ci/` so `node --test` runs them).
