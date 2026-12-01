---
id: T-0417
title: THREE-BRIDGE, REPO-MAP and ARCHITECTURE cover ArtSlot and the art catalog
kind: docs
status: ready
chapter: none
size: S
model: sonnet
depends: []
files: [docs/THREE-BRIDGE.md, docs/REPO-MAP.md, docs/ARCHITECTURE.md]
---

## Goal

T-0172 landed `src/three/assets/ArtSlot.ts`, `artCatalog.ts` and the meshopt decoder in `GltfAssets.ts` with no doc changes. Describe them in these three docs as built. THREE-BRIDGE line ~78 points at PERFORMANCE.md "(planned, T-0056)", but T-0056 is done and the file does not exist: mark it `(planned)` without a ticket id. ChapterStage is `(planned)`. Describe only what exists. Do NOT run Prettier outside these files.

## Acceptance

- docs-links and the docs honesty tests pass; every new path resolves. `corepack pnpm gate` exits 0.
