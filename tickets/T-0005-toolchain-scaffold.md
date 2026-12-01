---
id: T-0005
title: Scaffold Phaser 4 + TypeScript + Vite + Vitest with pnpm via corepack
kind: task
status: ready
chapter: none
parent: none
size: M
model: sonnet
depends: [T-0004]
files: [package.json, pnpm-lock.yaml, tsconfig.json, vite.config.ts, eslint.config.js, .dependency-cruiser.cjs, index.html, src/main.ts, .nvmrc, .prettierrc.json]
---
## Goal
Pin phaser 4.2.1, three 0.187, vite, vitest, typescript, typescript-eslint, dependency-cruiser. Declare scripts: dev, build, preview, typecheck, lint, depcruise, test, check:post-merge, gate. index.html stacks a #three-layer canvas under #game; Phaser runs transparent. depcruise rule: src/core and src/story must not import phaser, three, src/game or src/three. No game code. If TypeScript 7 breaks typescript-eslint or depcruise, fall back to a TS version they support and record it here.

## Acceptance
- [ ] `corepack pnpm gate` passes; a phaser import inside src/core makes `depcruise` fail (check, then remove it).
