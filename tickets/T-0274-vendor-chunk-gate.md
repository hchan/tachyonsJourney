---
id: T-0274
title: Phaser vendor chunk and size check in the gate
kind: ci
status: draft
chapter: none
size: S
model: sonnet
depends: [T-0094, T-0232]
files: [vite.config.ts, package.json, tools/ci/size-check.ts, tools/ci/size-check.test.ts, docs/BUNDLE-SIZE.md]
---

## Goal
Split Phaser (and three) into vendor chunks in vite.config.ts and add the T-0094 size check to the gate script. Needs owner size budgets.

## Acceptance
- [ ] Build emits vendor chunks; gate runs the size check.
- [ ] Gate green.
