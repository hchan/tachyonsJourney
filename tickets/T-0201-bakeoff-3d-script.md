---
id: T-0201
title: Image-to-3D bake-off script
kind: art
status: blocked
chapter: none
parent: T-0043
size: M
model: sonnet
depends: [T-0118, T-0200]
files: [tools/gpu/bakeoff_3d.py, tools/gpu/test_bakeoff_3d.py]
---
## Goal
Cut out with a NAMED model (isnet-general-use or birefnet-general), then run TripoSR with --no-remove-bg. Never use the default BRIA RMBG-2.0 remover (paid licence). Record seconds, peak VRAM and triangle count.

## Acceptance
- [ ] A test asserts the command line always has --no-remove-bg and a named cutout model.
- [ ] gate green.
