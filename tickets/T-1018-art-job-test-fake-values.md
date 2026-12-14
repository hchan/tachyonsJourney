---
id: T-1018
title: art-job test FAKE config values must not collide with stage script text
kind: test
status: ready
chapter: none
parent: T-0043
priority: low
size: S
model: sonnet
depends: []
files: [tools/ci/art-job.test.ts, tools/gpu/stages/blender_cleanup.py]
---
## Goal
`TJ_GPU_MODE: 'direct'` in `FAKE` (tools/ci/art-job.test.ts) is a common word. The dry-run leak check fails when any uploaded stage script contains it; `blender_cleanup.py` had to spell Blender's `use_pass_direct` in parts to avoid that. Give FAKE unique values (as for host and distro) or check only host and distro, then restore the plain Blender attribute names in `tools/gpu/stages/blender_cleanup.py`.
## Acceptance
- [ ] `corepack pnpm gate` exits 0 with the plain `use_pass_direct` / `use_pass_indirect` names
