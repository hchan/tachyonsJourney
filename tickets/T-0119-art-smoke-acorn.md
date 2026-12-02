---
id: T-0119
title: Smoke job - the ch08 acorn as a GLB and a sprite atlas, with provenance
kind: art
status: blocked
chapter: ch08
parent: T-0043
size: M
model: opus
depends: [T-0111, T-0114, T-0115, T-0118, T-0165, T-0491]
files: [public/assets/models/ch08-acorn/acorn.glb, public/assets/sprites/acorn.png, public/assets/sprites/acorn.json, art/provenance/models/ch08-acorn/acorn.glb.json, art/provenance/sprites/acorn.png.json, art/provenance/sprites/acorn.json.json, public/assets/LICENSES.md]
---
## Goal
Run the whole pipeline once on a simple prop and meet T-0043's acceptance (one image to a GLB and a sprite). Concept (SDXL, 4 seeds) -> owner picks -> cutout -> TripoSR -> Blender cleanup (prop tier) -> meshopt via gltf-transform -> sprite bake -> fetch to `~/.scratch/tj-art/` -> owner approves -> files, manifests and LICENSES rows in the repo.

Blocked: needs the installed PC (T-0111), the owner's choice and approval, and the checks it relies on.

## Acceptance
- [ ] `node tools/ci/glb-budget.ts` and `node tools/ci/art-provenance.ts` exit 0; `corepack pnpm test` green (licence rows, provenance, secrets scan).
- [ ] Rows in `public/assets/LICENSES.md` in the five-column format of `docs/art/GPU-ART.md` section 7, status `owner-made-unconfirmed` until the owner confirms in writing.
- [ ] Measured: peak VRAM per stage, time per stage, final triangle count and file size, recorded in this ticket and copied into GPU-ART section 10 by the main session.
- [ ] Owner looks at the GLB (any glTF viewer) and the atlas and says keep.

## Notes / DO NOT
- `public/assets/LICENSES.md` is a shared file: no other ticket may touch it while this one is in progress.
- Rejected candidates stay in `~/.scratch/tj-art/`; never commit them.
- Loading the GLB in a `ThreeStage` is not part of this ticket.

- 2026-12-01: depends re-pointed (T-0113 replaced by T-0165, T-0116 by T-0491). Per the modelManifest.ts layout the GLB path is `public/assets/models/ch08-<slug>/acorn.glb`. Stays blocked (needs the owner at the PC).
