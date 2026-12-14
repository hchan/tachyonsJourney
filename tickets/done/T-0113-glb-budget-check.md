---
id: T-0113
title: GLB budget check for public/assets/3d (triangles, texture size, file size)
kind: ci
status: dropped
chapter: none
parent: T-0043
size: S
model: sonnet
depends: []
files: [tools/ci/glb-budget.ts, tools/ci/glb-budget.test.ts]
---
## Goal
A Node script (no new dependencies) that reads a binary glTF and enforces the budgets in `docs/art/GPU-ART.md` section 4.

- Parse the GLB header, the JSON chunk and the BIN chunk.
- Triangles: for each primitive, mode 4 (default) is index count / 3 (or POSITION count / 3 when unindexed); modes 5 and 6 are count - 2; points and lines count 0.
- Textures: read the width and height of each embedded image from its bytes (PNG IHDR, JPEG SOF0/SOF2, WebP VP8, VP8L, VP8X).
- Tier from the path: `3d/hero/` = 5,000 tris, 1024 px, 600 KB; `3d/props/` = 2,000 tris, 512 px, 200 KB. Any other folder under `3d/` is an error.
- Fail on external `uri` buffers or images (must be self-contained), more than one material, or more than one mesh.
- CLI: `node tools/ci/glb-budget.ts [files...]`, default every `.glb` under `public/assets/3d/`. Exit 0 within budget, 1 over budget or invalid (one line per problem, file and number), 2 usage or unreadable file.

## Acceptance
- [ ] `tools/ci/glb-budget.test.ts` (runs under `node --test` in `corepack pnpm test`) builds small GLBs in memory and covers: a 12-triangle prop passes; a prop over 2,000 triangles fails and names the count; a 2048 px PNG texture in a prop fails; an external `uri` fails; a triangle strip counts count - 2; a non-GLB file exits 2.
- [ ] One test runs the check over the real `public/assets/3d/` (passes while the folder is empty or missing).
- [ ] The tests fail with the script removed.

## Notes / DO NOT
- No `package.json` change (wiring a script name is a main-session follow-up). No gltf library.
- Meshopt-compressed buffers (`EXT_meshopt_compression`) keep their accessor counts in JSON, so triangle counting still works without decoding; add a test for that.

## Audit note (2026-12-01)
Superseded by T-0165 (`tools/ci/glb-budget.ts` exists). The budgets still need the owner to confirm.
