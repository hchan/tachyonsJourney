---
id: T-0616
title: Record the GPU art-stack install results and owner approvals in docs
kind: docs
status: done
chapter: none
parent: T-0043
priority: high
size: M
model: sonnet
depends: []
files: [docs/art/GPU-ART.md, docs/art/GPU-TRANSPORT.md, docs/art/STYLE-BIBLE.md, tickets/done/T-0110-gpu-recon.md, tickets/done/T-0111-gpu-install.md]
---
## Goal
Summarise `~/.scratch/gpu-art/install-report-2026-12-01.md` (read it; never copy it whole) into the repo.

- T-0110: add `## Results`: GPU and VRAM, driver, CUDA, idle VRAM, RAM, CPUs, disk free, Python, git, Node 18.19 (below the required 22), and the fact that the job server doesn't apply (direct ssh plus the lane lock).
- T-0111: tick steps with versions (torch 2.14.1+cu126, the pip pins, the TripoSR commit, Blender 5.2.5 LTS, its sha256 checked). Leave steps 3, 11 and 12 open. Add the model licence table and "no HF token needed".
- GPU-ART.md: a new section "13. Install results (2026-12-01)" covering the measured VRAM and time, what is degraded, disk use and the owner steps still open. Update the §11 statuses (T-0110 and T-0111 have results; T-0112 is done). In §10, answer the items that are now measured.
- GPU-ART.md §5, plus a callout in §13: **rembg's default model is `bria-rmbg` (paid licence for commercial use). Always name `u2net`. Run TripoSR with `--no-remove-bg`.**
- STYLE-BIBLE.md: change the status line to say the owner approved the palette and the Tachyon face rules as written on 2026-12-01.
- GPU-TRANSPORT.md §9: the owner allows art jobs on the PC under the GPU-lane lock, never during 23:00–07:00.

## Acceptance
- [ ] `git grep -nE 'Ubuntu 2|kernel|microsoft-standard|@|[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+'` on the five files finds no host, IP, user, alias, distro or kernel string. Write `<gpu-host-alias>` wherever a host would go.
- [ ] `corepack pnpm gate` exits 0 (docs links and docs:planned included).

## Notes / DO NOT
- Don't change any ticket's `status:`. The main session sets T-0110 and T-0111 to done.
- `~/tj-art/...` paths are on the PC. If docs:planned flags them, write them as code without links.
- File follow-ups as `T-new-*.md`: onnxruntime-gpu for CUDA 12 in the venv, and torchmcubes with GPU (needs an owner sudo step).
