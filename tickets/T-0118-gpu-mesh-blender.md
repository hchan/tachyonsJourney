---
id: T-0118
title: GPU scripts, part 2 - image to 3D, Blender cleanup and sprite bake
kind: task
status: done
chapter: none
parent: T-0043
size: M
model: sonnet
depends: [T-0117]
files: [tools/gpu/to3d.py, tools/gpu/blender/cleanup.py, tools/gpu/blender/bake_sprites.py, tools/gpu/test_to3d.py]
---
## Goal
Stages 3, 4 and 6 of `docs/art/GPU-ART.md` section 3, using `tools/gpu/manifest.py` for stage records.

- `to3d.py`: TripoSR by default (pinned repo commit as an argument default), SF3D with `--model sf3d`; input a cutout PNG, output a raw mesh (OBJ or GLB) and a stage record. Use the cutout from stage 2; turn off any built-in background remover so no non-commercial remover runs.
- `blender/cleanup.py` (run as `blender -b -P cleanup.py -- --in raw --out x.glb --tier prop|hero`): merge by distance, recalculate normals, decimate to the tier's triangle budget, origin at the base, height 1 unit, bake vertex colour into one texture of the tier's size, one material, export a self-contained GLB.
- `blender/bake_sprites.py`: render N yaw angles (default 8) at 256 px with a transparent background and a soft outline, pack a PNG atlas plus a JSON frame map Phaser can load.

## Acceptance
- [ ] `python3 -I -m unittest discover -s tools/gpu -p 'test_*.py'` passes on the Mac: argument parsing, tier budgets match `docs/art/GPU-ART.md` section 4, the deny-list is refused, background removal is disabled in the TripoSR call arguments.
- [ ] The tests fail with `to3d.py` removed.
- [ ] Blender scripts import `bpy` only when run inside Blender; their pure helpers (budget table, atlas layout) are tested from plain Python.

## Notes / DO NOT
- Do not vendor TripoSR or SF3D code into the repo; the PC clones them (T-0111).
- No real run here; T-0119 does that.

Landed via T-0625.
