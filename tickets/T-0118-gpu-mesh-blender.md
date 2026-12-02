---
id: T-0118
title: GPU stage scripts, part 2 - mesh, Blender cleanup and sprites
kind: task
status: ready
chapter: none
parent: T-0043
size: M
model: sonnet
depends: [T-0117]
files: [tools/gpu/stages/mesh.py, tools/gpu/stages/cleanup.py, tools/gpu/stages/sprites.py, tools/gpu/stages/blender_cleanup.py, tools/gpu/stages/blender_sprites.py, tools/gpu/stages/test_mesh.py]
---
## Goal
- `mesh.py`: runs `~/tj-art/TripoSR/run.py` (commit `107cefdc244c39106fa830359024f6a2f1c78871`, model revision `5b521936b01fbe1890f6f9baed0254ab6351c04a`) with **`--no-remove-bg`** at mc-resolution 256, on the u2net cutout. Note that torchmcubes is a CPU shim on the PC (about 10 s).
- `cleanup.py` and `sprites.py` call `~/tj-art/bin/blender -b -P blender_*.py -- ...`. The wrapper is required because it sets `LD_LIBRARY_PATH` so Cycles sees the GPU.
- The bpy scripts target the Blender 5.2 API: merge by distance, normals, decimate to the GPU-ART §4 tier, one baked texture, a self-contained GLB; 8 yaw angles at 256 px into a PNG atlas plus a Phaser JSON.

## Acceptance
- [ ] `python3 -I -m unittest discover -s tools/gpu/stages` passes on the Mac: argv contains `--no-remove-bg`, no rembg import in `mesh.py`, the tier budgets match §4, the atlas layout helper works. Importing `bpy` happens only inside Blender.

## Notes / DO NOT
- Don't vendor TripoSR. No real run (T-0119).
