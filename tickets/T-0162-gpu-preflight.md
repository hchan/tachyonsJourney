---
id: T-0162
title: PC preflight and the CLI preflight verb
kind: ci
status: draft
chapter: none
parent: T-0043
size: S
model: sonnet
depends: [T-0161]
files: [tools/gpu/preflight.ts, tools/gpu/cli.ts, tools/ci/gpu-preflight.test.ts]
---
## Goal
preflight(transport,cfg) -> {ok, checks[reachable, wsl, gpu, disk, python, lock]}. Pure parsers parseNvidiaSmi, parseDfKb (needs 40 GB free), parsePyProbe. Exit codes 0, 2, 97, 98, 99, 124.

## Acceptance
- [ ] Fixtures: nvidia-smi missing, low VRAM, low disk each fail with a safe message.
- [ ] Tests fail with the module removed. corepack pnpm gate green.

## Opus plan 2026-11-30 (shrink)
Preflight = ping plus the job server's status reply (GPU, disk, load), as in the sibling's `ctl.py`.
