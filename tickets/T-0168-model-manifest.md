---
id: T-0168
title: Generated model manifest and chapter size totals
kind: feature
status: draft
chapter: none
parent: T-0043
size: M
model: sonnet
depends: [T-0165]
files: [tools/ci/asset-manifest.ts, tools/ci/asset-manifest.test.ts, src/three/assets/modelManifest.ts, src/three/assets/modelManifest.test.ts]
---
## Goal
buildManifest(publicDir) writes src/three/assets/modelManifest.ts (pure data: id, path, tier, chapters, bytes, triangles, sha256, status) plus modelUrl(id). --check exits 1 on drift. Every chapters id must be in the registry. Run three-disposal-reviewer.

## Acceptance
- [ ] Deterministic output; --check catches drift; unknown chapter id fails.
- [ ] Tests fail with the module removed. corepack pnpm gate green.
