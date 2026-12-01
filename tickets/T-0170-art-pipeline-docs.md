---
id: T-0170
title: Art pipeline docs and budgets
kind: docs
status: ready
chapter: none
parent: T-0043
size: S
model: sonnet
depends: [T-0165, T-0166, T-0167, T-0168, T-0169]
files: [docs/art/GPU-ART.md, docs/art/ASSET-PIPELINE.md]
---
## Goal
Update GPU-ART s3, s4, s7 to the proposed budgets (mark them "owner to confirm"), statuses and steps; new ASSET-PIPELINE.md describes what exists, planned marked (planned). Decimation runs on the PC (Blender cleanup.py, gltfpack or gltf-transform via npx, not repo dependencies); the Mac only checks.

## Acceptance
- [ ] docs-reviewer clean.

## Audit note (2026-12-01)
All depends are done. Budgets in GPU-ART s4 are marked "owner to confirm" until the owner agrees them.
