---
id: T-1295
title: Fix stale glb-budget is not in gate lines
kind: docs
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [docs/art/ASSET-PIPELINE.md, docs/art/GPU-ART.md]
---
## Goal
gate already ends with node tools/ci/glb-budget.ts. Remove the (planned) and not-part-of-gate wording at ASSET-PIPELINE.md lines ~46 and ~81 and GPU-ART.md line ~88; say the folder-wide totals check runs in every gate. corepack pnpm docs:planned stays green.
