---
id: T-0402
title: PC QA Chrome uses the RTX 4060, not the integrated AMD GPU
kind: ci
status: ready
chapter: none
size: S
model: sonnet
depends: []
files:
  - tools/qa/chrome-flags.ts
  - tools/qa/chrome-flags.test.ts
  - tools/qa/remote-chrome.ts
  - tools/qa/remote-chrome.test.ts
  - tools/qa/remote.ts
  - tools/qa/remote.test.ts
  - docs/TESTING.md
---

## Goal

The first real PC run (2026-12-01, after T-0394) passed smoke with `browser: pc`, but reported `webglRenderer: ANGLE (Microsoft Corporation, D3D12 (AMD Radeon(TM) Graphics), OpenGL 4.6)`. Mesa's d3d12 driver picked the CPU's integrated GPU instead of the NVIDIA card that the GPU guard measures.

- Add `MESA_D3D12_DEFAULT_ADAPTER_NAME: 'NVIDIA'` to `GPU_ENV` in `tools/qa/chrome-flags.ts` (Mesa matches the adapter name by substring).
- After a PC run, if `webglRenderer` does not contain `NVIDIA`, fall back to the laptop the same way as for a software renderer, with a reason like `wrong GPU: <renderer>`; with `--remote`, fail with that reason. Put the check where the software-renderer check already is.
- Update `docs/TESTING.md` to say the PC run uses the NVIDIA card and what happens otherwise. Never write the PC's host, IP or user.

Do NOT run Prettier on files outside this list. Tests use fixtures only and never contact the PC.

## Acceptance

- New tests fail first: `GPU_ENV` has the adapter name; an AMD renderer string is treated as a fallback reason.
- `corepack pnpm gate` exits 0. The main session re-runs `qa smoke --remote` and checks the renderer names NVIDIA.
