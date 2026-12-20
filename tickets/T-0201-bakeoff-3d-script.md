---
id: T-0201
title: Image-to-3D bake-off script
kind: art
status: ready
chapter: none
parent: T-0043
size: M
model: sonnet
depends: [T-0118]
priority: low
files: [tools/gpu/stages/bakeoff_3d.py, tools/gpu/stages/test_bakeoff_3d.py]
---
## Goal
Cut out with a NAMED model (isnet-general-use or birefnet-general), then run TripoSR with --no-remove-bg. Never use the default BRIA RMBG-2.0 remover (paid licence). Record seconds, peak VRAM and triangle count.

## Acceptance
- [ ] A test asserts the command line always has --no-remove-bg and a named cutout model.
- [ ] gate green.

## Notes (main session, 2026-12-20)
- Unblocked: every dependency is done, and this ticket is the script plus fake-pipeline tests only. Running it on the PC is T-0202 (owner at the PC).
- Files moved under `tools/gpu/stages/`, next to `concept.py`, `cutout.py` and `mesh.py`; reuse their helpers and `_manifest.py` rather than copying code. Prompts come from `art/bakeoff/prompts.json` (T-0199).
- The tests must run without torch or a GPU: `python3 -I -m unittest discover -s tools/gpu/stages` (all tests in the folder pass). Never download a model in a test.
- No host, IP, user, key or token anywhere; `node tools/ci/pc-secrets.ts` passes.
