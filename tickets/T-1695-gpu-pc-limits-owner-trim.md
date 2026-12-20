---
id: T-1695
title: GPU PC limits - drop the 22:30 QA cutoff; the preflight VRAM bar fits offloaded SDXL and shows the number
kind: tooling
status: ready
chapter: none
parent: T-0043
priority: high
size: S
model: sonnet
depends: []
files: [tools/gpu/pc-lock.ts, tools/ci/gpu-lock.test.ts, tools/qa/remote-chrome.test.ts, tools/gpu/preflight.ts, tools/ci/gpu-preflight.test.ts, docs/TESTING.md, docs/art/GPU-TRANSPORT.md, docs/art/GPU-ART.md]
---
## Goal
Two limits on the GPU PC are stricter than the owner's rules.

1. **22:30 QA cutoff (owner, 2026-12-20: "just remove that rule").** The owner's quiet hours are 23:00 to 07:00 for every run (decided 2026-12-01). Browser QA also refuses from 22:30, and nobody decided that. In `pc-lock.ts` (near line 93) drop `isQa`'s earlier label and the `qaClause` minutes clause, so QA and art jobs share 23:00 to 07:00. The busy message becomes "The GPU PC is reserved overnight: no runs from 23:00 until 07:00." Update the tests that pin the old message (`gpu-lock.test.ts` near lines 60 and 160, `remote-chrome.test.ts` near line 211): QA at 22:45 is now allowed, and at 23:00 refused.
2. **Preflight VRAM bar.** `MIN_VRAM_MIB = 7000` in `preflight.ts` refuses every art job when about 1 GB of the 8 GB card is in use elsewhere. The concept stage runs SDXL fp16 with `enable_model_cpu_offload()` and a tiled VAE (`stages/concept.py` lines 47-50), so only one sub-model is on the GPU at a time (the fp16 UNet is about 4.8 GiB). Lower the bar to 6144 MiB. Make the fail message carry the measured number: `free VRAM is <n> MiB, below 6144 MiB`, and the pass message stays `GPU has <n> MiB free`. The agreed run guard in `pc-lock.ts` (at most 30 % use, at least 2048 MiB free) is unchanged.

Docs: TESTING.md line 160 and GPU-TRANSPORT.md lines 138, 184 and 190; GPU-ART.md line 136. Say the 22:30 cutoff was removed by the owner on 2026-12-20.

## Acceptance
- [ ] Fails first: a `gpu-lock.test.ts` case where QA at 22:45 is allowed, and a `gpu-preflight.test.ts` case where 6500 MiB free passes and 6000 MiB fails with the number in the message.
- [ ] No `22:30` is left in `tools/` or `docs/` outside changelog or history lines.
- [ ] `corepack pnpm test`, typecheck, lint and depcruise pass.

## Notes / DO NOT
- Keep 23:00 to 07:00, the GPU-lane lock, the 30 % use / 2048 MiB guard and the memory floor exactly as they are.
- No PC access, no network. Never write the PC's host, user, IP or alias; run `node tools/ci/pc-secrets.ts`.
