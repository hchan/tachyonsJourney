---
id: T-0477
title: Check that art catalogue entries point to real models
kind: task
status: ready
priority: normal
chapter: none
parent: none
size: S
model: sonnet
depends: []
files: [src/three/assets/artCatalog.test.ts]
---
## Goal

Every `ART_CATALOG` modelId must exist in `MODELS`. Test with a fake bad entry to show the check fails.

## Acceptance

- [ ] Tests fail first (shown by a deliberate code change, then reverted), then pass.
- [ ] `corepack pnpm gate` exits 0.
