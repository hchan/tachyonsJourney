---
id: T-0110
title: Read-only recon of the 4060 PC through the shared job server
kind: spike
status: blocked
chapter: none
parent: T-0043
size: S
model: sonnet
depends: []
files: [tickets/T-0110-gpu-recon.md]
---
## Goal
Find out what the PC already has before anything is installed, without changing it. Plan: `docs/art/GPU-ART.md` sections 6, 9 and 10.

Blocked: the shared job server on the PC belongs to another project. The owner must confirm this repo may submit jobs to it and say how (submit command, lane name, spec format, file upload, result fetch). Until then nothing here runs.

## Acceptance
- [ ] A `## Results` section in this ticket records, from read-only commands run as jobs: GPU name and VRAM (`nvidia-smi`), driver and CUDA version, WSL distro and version, free disk in the WSL home, system RAM and the WSL memory cap, Python version, whether Blender, Node and git are present, measured free VRAM when idle.
- [ ] Results record the job server facts: whether this repo's jobs are accepted, the GPU lane name, the job-spec format, how files go up and come back, retention, and any night-only window for bulk art jobs.
- [ ] `git grep` on the ticket finds no host name, IP address, user name, key path or token.

## Notes / DO NOT
- Read-only: no installs, no `pip`, no `apt`, no model downloads.
- Never ssh to the PC by hand; only through the job server. Report its "unreachable" or "not set up" exits instead of working around them.
- Never write the host, IP, user, key path or any token into this repo or into the report.
