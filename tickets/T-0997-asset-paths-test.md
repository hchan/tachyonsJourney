---
id: T-0997
title: Test that every allAssetPaths() file exists and keys are unique
kind: test
chapter: none
parent: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/assets.test.ts]
---
## Goal
New test: every path from `allAssetPaths()` (src/game/assets.ts) exists under public/, and asset keys are unique. If assets.test.ts already exists, extend it.
## Acceptance
- [ ] Adding a missing path or a duplicate key makes it fail.
- [ ] `corepack pnpm gate` exits 0.
