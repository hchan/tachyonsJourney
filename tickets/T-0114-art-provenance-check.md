---
id: T-0114
title: Provenance manifest for every AI-assisted asset, checked in tests
kind: ci
status: ready
chapter: none
parent: T-0043
size: S
model: sonnet
depends: []
files: [tools/ci/art-provenance.ts, tools/ci/art-provenance.test.ts, art/provenance/README.md]
---
## Goal
Every file under `public/assets/3d/` and `public/assets/sprites/` must have `art/provenance/<same path>.json`. Schema (documented in `art/provenance/README.md`): `asset`, `sha256`, `tier`, `stages[]` (each: `stage`, `tool`, `model` repo id or null, `revision`, `licence` SPDX id or exact name, `licenceUrl`, `checked` date), `prompt`, `negativePrompt`, `seeds[]`, `conceptSha256`, `approvedBy`, `approvedOn`. See `docs/art/GPU-ART.md` section 7.

- Allow-list of models with their expected licence (SDXL 1.0 base, FLUX.1 schnell, TripoSR, rembg u2net and isnet, BiRefNet, Stable Fast 3D, Blender, gltf-transform, gltfpack) as a constant in the script.
- Deny-list by repo id pattern: Hunyuan3D, FLUX.1-dev, briaai RMBG. A denied model is always an error.
- `approvedBy` must be `owner`; an empty value fails.
- CLI: `node tools/ci/art-provenance.ts`. Exit 0 all good, 1 any problem (one line each), 2 usage.

## Acceptance
- [ ] `tools/ci/art-provenance.test.ts` uses a temp folder under the OS temp dir created by `fs.mkdtemp` and covers: valid manifest passes; missing manifest fails; sha256 mismatch fails; a model not on the allow-list fails; a licence that does not match the allow-list fails; FLUX.1-dev fails; empty `approvedBy` fails.
- [ ] One test runs over the real repo (passes while the asset folders are empty or missing).
- [ ] The tests fail with the script removed.

## Notes / DO NOT
- Do not change `public/assets/LICENSES.md` or `src/game/licenses.test.ts`; this is an extra check, not a replacement.
- Manifests never contain a host, IP, user name, path on the PC or token.
