---
id: T-1708
title: Art docs say the concept stage has run on the PC
kind: docs
status: ready
chapter: none
parent: none
priority: low
size: XS
model: sonnet
depends: []
files: [docs/art/ASSET-PIPELINE.md, docs/art/GPU-ART.md]
---
## Goal
`docs/art/ASSET-PIPELINE.md` (lines 4, 13, 79) and `docs/art/GPU-ART.md` line 5 say no stage script has run on the PC. That is stale: on 2026-12-20 the concept stage (`concept.py`, SDXL base 1.0) ran five batches of four images for the ch08 acorn prop through `node tools/gpu/cli.ts run <spec.json>`. Update both docs:
- The concept stage has run. Cutout, mesh, cleanup and sprites have not run on the PC (keep `(planned)`).
- Add a short "Findings" note to GPU-ART.md. Text-only prompts did not give a usable acorn: faces appeared with the character template, photoreal results with "object study" wording, and pots, egg cups or multi-object sheets with prop wording. The prop negative prompt from T-1706 removed the faces. The ch08 acorn keeps its procedural look (`src/three/assets/propLooks.ts`). An image-to-image mode is `(planned)` (T-1709).
- No art has been imported, so no LICENSES row and no GLB.

## Acceptance
- [ ] docs-reviewer clean: every path and command named exists, and nothing planned is described as built.
- [ ] `node tools/ci/pc-secrets.ts` and `corepack pnpm test` pass.

## Notes / DO NOT
- No host, IP, user, alias or path of the GPU PC. Do not name job ids.
